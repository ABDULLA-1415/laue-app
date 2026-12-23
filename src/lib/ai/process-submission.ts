import OpenAI from "openai";
import {
  getOpenAIChatModel,
  getOpenAIEmbeddingModel,
  isOpenAIConfigured,
} from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  averageEmbeddings,
  determineGeographicScope,
  scoreGroupCandidate,
  type GroupCandidate,
} from "@/lib/ai/similarity";
import type { CategoryRecord } from "@/lib/types";

export interface AiAnalysisOutput {
  categorySlug: string;
  confidence: number;
  summary: string;
  keywords: string[];
  groupTitle: string;
}

export interface ProcessSubmissionResult {
  processed: boolean;
  aiStatus: "completed" | "failed";
  error?: string;
  categorySlug?: string;
  problemGroupId?: string | null;
}

function getOpenAIClient(): OpenAI | null {
  if (!isOpenAIConfigured()) return null;
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });
}

export function buildEmbeddingInput(params: {
  title: string;
  description: string;
  countryName: string;
  stateOrProvince?: string | null;
  districtOrRegion?: string | null;
  city?: string | null;
  summary?: string;
  keywords?: string[];
}): string {
  const locationParts = [
    params.city,
    params.districtOrRegion,
    params.stateOrProvince,
    params.countryName,
  ]
    .filter((p) => Boolean(p && p.trim()))
    .join(", ");

  return [
    `Title: ${params.title}`,
    `Location: ${locationParts}`,
    params.summary ? `Summary: ${params.summary}` : "",
    params.keywords?.length ? `Keywords: ${params.keywords.join(", ")}` : "",
    `Details: ${params.description.slice(0, 2000)}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export async function analyzeSubmissionWithOpenAI(
  openai: OpenAI,
  input: {
    title: string;
    description: string;
    countryName: string;
    stateOrProvince?: string | null;
    city?: string | null;
    categories: Pick<CategoryRecord, "slug" | "name" | "description">[];
  }
): Promise<AiAnalysisOutput> {
  const categoryList = input.categories
    .map((c) => `- ${c.slug} (${c.name}): ${c.description}`)
    .join("\n");

  const systemPrompt = [
    "You are an impartial civic-technology triage assistant for LAUE.",
    "Analyze a citizen-submitted societal problem report.",
    "Rules:",
    "1. Preserve the user's original meaning faithfully.",
    "2. Never present unverified allegations or personal claims as verified facts; frame summaries neutrally as reported concerns (e.g., 'A resident reported...').",
    "3. Choose the single best matching category slug strictly from the provided list.",
    "4. Extract 3 to 6 concise, lowercase topical keywords (excluding personal names).",
    "5. Provide a short neutral theme title (4 to 9 words) suitable for grouping similar recurring reports.",
    "Return valid JSON only matching schema: { categorySlug: string, confidence: number (0..1), summary: string, keywords: string[], groupTitle: string }.",
  ].join("\n");

  const userPrompt = [
    `Available categories:\n${categoryList}`,
    `\nLocation: ${[input.city, input.stateOrProvince, input.countryName].filter(Boolean).join(", ")}`,
    `Title: ${input.title}`,
    `Description: ${input.description}`,
  ].join("\n");

  const completion = await openai.chat.completions.create({
    model: getOpenAIChatModel(),
    temperature: 0.2,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  });

  const rawText = completion.choices[0]?.message?.content || "{}";
  const parsed = JSON.parse(rawText) as Partial<AiAnalysisOutput>;

  const validSlugs = new Set(input.categories.map((c) => c.slug));
  const categorySlug =
    parsed.categorySlug && validSlugs.has(parsed.categorySlug)
      ? parsed.categorySlug
      : validSlugs.has("other")
        ? "other"
        : input.categories[0]?.slug || "other";

  const confidence =
    typeof parsed.confidence === "number" &&
    parsed.confidence >= 0 &&
    parsed.confidence <= 1
      ? Number(parsed.confidence.toFixed(3))
      : 0.75;

  const summary =
    typeof parsed.summary === "string" && parsed.summary.trim().length >= 10
      ? parsed.summary.trim().slice(0, 800)
      : `Reported concern regarding ${input.title.trim()}.`;

  const keywords = Array.isArray(parsed.keywords)
    ? parsed.keywords
        .map((k) => String(k).trim().toLowerCase())
        .filter((k) => k.length > 1 && k.length <= 40)
        .slice(0, 6)
    : [];

  const groupTitle =
    typeof parsed.groupTitle === "string" && parsed.groupTitle.trim().length >= 4
      ? parsed.groupTitle.trim().slice(0, 140)
      : input.title.trim().slice(0, 140);

  return {
    categorySlug,
    confidence,
    summary,
    keywords,
    groupTitle,
  };
}

export async function processSubmissionAI(
  submissionId: string,
  options: { preserveManualCategory?: boolean } = {}
): Promise<ProcessSubmissionResult> {
  const admin = createAdminClient();
  if (!admin) {
    return {
      processed: false,
      aiStatus: "failed",
      error: "Database service role is not configured.",
    };
  }

  const { data: submission, error: fetchErr } = await admin
    .from("submissions")
    .select("*")
    .eq("id", submissionId)
    .maybeSingle();

  if (fetchErr || !submission) {
    return {
      processed: false,
      aiStatus: "failed",
      error: "Submission record could not be found.",
    };
  }

  const openai = getOpenAIClient();
  if (!openai) {
    await admin
      .from("submissions")
      .update({
        ai_status: "failed",
        ai_error:
          "OPENAI_API_KEY is not configured. Submission safely stored for later processing.",
      })
      .eq("id", submissionId);

    return {
      processed: false,
      aiStatus: "failed",
      error: "OPENAI_API_KEY is not configured.",
    };
  }

  await admin
    .from("submissions")
    .update({ ai_status: "processing", ai_error: null })
    .eq("id", submissionId);

  try {
    const { data: categoriesRaw } = await admin
      .from("categories")
      .select("id, slug, name, description, icon, is_active, sort_order, created_at")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    const categories = (categoriesRaw || []) as CategoryRecord[];
    const categoryBySlug = new Map(categories.map((c) => [c.slug, c]));

    const { data: thresholdSetting } = await admin
      .from("platform_settings")
      .select("value")
      .eq("key", "ai_similarity_threshold")
      .maybeSingle();
    const similarityThreshold =
      Number(thresholdSetting?.value) >= 0.5 &&
      Number(thresholdSetting?.value) <= 0.98
        ? Number(thresholdSetting?.value)
        : 0.78;

    const analysis = await analyzeSubmissionWithOpenAI(openai, {
      title: submission.title,
      description: submission.description,
      countryName: submission.country_name,
      stateOrProvince: submission.state_or_province,
      city: submission.city,
      categories,
    });

    const matchedCategory = categoryBySlug.get(analysis.categorySlug);
    const resolvedCategoryId =
      options.preserveManualCategory && submission.category_id
        ? submission.category_id
        : matchedCategory?.id ?? submission.category_id;

    const embeddingText = buildEmbeddingInput({
      title: submission.title,
      description: submission.description,
      countryName: submission.country_name,
      stateOrProvince: submission.state_or_province,
      districtOrRegion: submission.district_or_region,
      city: submission.city,
      summary: analysis.summary,
      keywords: analysis.keywords,
    });

    const embeddingResp = await openai.embeddings.create({
      model: getOpenAIEmbeddingModel(),
      input: embeddingText,
    });
    const embedding = embeddingResp.data[0]?.embedding;
    if (!embedding || !Array.isArray(embedding)) {
      throw new Error("OpenAI returned an empty embedding vector.");
    }

    const vectorString = `[${embedding.join(",")}]`;

    // Find candidate problem groups in the same country via pgvector
    const { data: candidateGroupsRaw } = await admin.rpc(
      "match_similar_problem_groups",
      {
        query_embedding: vectorString,
        p_country_code: submission.country_code,
        p_category_id: null,
        p_match_threshold: Math.max(0.65, similarityThreshold - 0.06),
        p_match_count: 6,
      }
    );

    const candidates = (candidateGroupsRaw || []) as GroupCandidate[];
    let bestGroup: GroupCandidate | null = null;
    let bestScore = 0;

    for (const candidate of candidates) {
      const { eligible, effectiveScore } = scoreGroupCandidate(
        candidate,
        {
          countryCode: submission.country_code,
          categoryId: resolvedCategoryId,
          stateOrProvince: submission.state_or_province,
          districtOrRegion: submission.district_or_region,
          city: submission.city,
        },
        similarityThreshold
      );
      if (eligible && effectiveScore > bestScore) {
        bestScore = effectiveScore;
        bestGroup = candidate;
      }
    }

    let problemGroupId: string | null = submission.problem_group_id || null;

    if (bestGroup && bestGroup.id !== problemGroupId) {
      // Attach to existing recurring problem group and update centroid & count
      const { data: fullGroup } = await admin
        .from("problem_groups")
        .select("id, submission_count, centroid_embedding, state_or_province, district_or_region, city, keywords")
        .eq("id", bestGroup.id)
        .single();

      if (fullGroup) {
        let updatedCentroid: number[] = embedding;
        if (typeof fullGroup.centroid_embedding === "string") {
          const parsedCentroid = fullGroup.centroid_embedding
            .replace(/^\[|\]$/g, "")
            .split(",")
            .map(Number);
          if (parsedCentroid.length === embedding.length) {
            updatedCentroid = averageEmbeddings(
              parsedCentroid,
              embedding,
              fullGroup.submission_count
            );
          }
        }

        const mergedKeywords = Array.from(
          new Set([
            ...(Array.isArray(fullGroup.keywords) ? fullGroup.keywords : []),
            ...analysis.keywords,
          ])
        ).slice(0, 10);

        // Widen scope if reports come from multiple cities within the same district/state/country
        const sameCity =
          fullGroup.city &&
          submission.city &&
          fullGroup.city.toLowerCase() === submission.city.toLowerCase();
        const sameDistrict =
          fullGroup.district_or_region &&
          submission.district_or_region &&
          fullGroup.district_or_region.toLowerCase() ===
            submission.district_or_region.toLowerCase();
        const sameState =
          fullGroup.state_or_province &&
          submission.state_or_province &&
          fullGroup.state_or_province.toLowerCase() ===
            submission.state_or_province.toLowerCase();

        const nextScope = sameCity
          ? "city"
          : sameDistrict
            ? "district"
            : sameState
              ? "state"
              : "country";

        await admin
          .from("problem_groups")
          .update({
            submission_count: fullGroup.submission_count + 1,
            geographic_scope: nextScope,
            keywords: mergedKeywords,
            centroid_embedding: `[${updatedCentroid.join(",")}]`,
          })
          .eq("id", fullGroup.id);

        problemGroupId = fullGroup.id;
      }
    } else if (!problemGroupId) {
      // Seed a new problem group for this issue pattern (hidden from public until count >= min_group_size)
      const scope = determineGeographicScope({
        stateOrProvince: submission.state_or_province,
        districtOrRegion: submission.district_or_region,
        city: submission.city,
      });

      const { data: createdGroup } = await admin
        .from("problem_groups")
        .insert({
          title: analysis.groupTitle,
          category_id: resolvedCategoryId,
          country_code: submission.country_code,
          country_name: submission.country_name,
          state_or_province: submission.state_or_province,
          district_or_region: submission.district_or_region,
          city: submission.city,
          geographic_scope: scope,
          group_summary: analysis.summary,
          keywords: analysis.keywords,
          submission_count: 1,
          centroid_embedding: vectorString,
          is_public: true,
        })
        .select("id")
        .single();

      if (createdGroup) {
        problemGroupId = createdGroup.id;
      }
    }

    await admin
      .from("submissions")
      .update({
        category_id: resolvedCategoryId,
        problem_group_id: problemGroupId,
        ai_summary: analysis.summary,
        ai_confidence: analysis.confidence,
        ai_keywords: analysis.keywords,
        embedding: vectorString,
        ai_status: "completed",
        ai_error: null,
      })
      .eq("id", submissionId);

    return {
      processed: true,
      aiStatus: "completed",
      categorySlug: analysis.categorySlug,
      problemGroupId,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message.slice(0, 400) : "AI processing failed.";
    await admin
      .from("submissions")
      .update({
        ai_status: "failed",
        ai_error: message,
      })
      .eq("id", submissionId);

    return {
      processed: false,
      aiStatus: "failed",
      error: message,
    };
  }
}
