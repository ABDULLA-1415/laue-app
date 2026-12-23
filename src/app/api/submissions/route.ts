import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCountryByCode } from "@/lib/countries";
import { isServiceRoleConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSubmissionSchema } from "@/lib/validation";
import {
  checkAndRecordRateLimit,
  computeContentHash,
  detectSpamSignals,
  extractClientIp,
  hashFingerprint,
  validateImageSignature,
} from "@/lib/security";
import { processSubmissionAI } from "@/lib/ai/process-submission";
import { sanitizePlainText } from "@/lib/utils";

export async function POST(request: Request) {
  if (!isServiceRoleConfigured()) {
    return NextResponse.json(
      {
        error:
          "LAUE database credentials are not configured yet. Please configure Supabase environment variables to accept and store problem submissions.",
        code: "SUPABASE_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Database client unavailable." },
      { status: 503 }
    );
  }

  try {
    const contentType = request.headers.get("content-type") || "";
    let rawPayload: Record<string, unknown> = {};
    let uploadedFile: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      rawPayload = {
        title: formData.get("title")?.toString() ?? "",
        description: formData.get("description")?.toString() ?? "",
        countryCode: formData.get("countryCode")?.toString() ?? "",
        stateOrProvince: formData.get("stateOrProvince")?.toString() ?? "",
        districtOrRegion: formData.get("districtOrRegion")?.toString() ?? "",
        city: formData.get("city")?.toString() ?? "",
        categoryId: formData.get("categoryId")?.toString() ?? "",
        anonymous: formData.get("anonymous")?.toString() !== "false",
        publicAttributionName:
          formData.get("publicAttributionName")?.toString() ?? "",
        consentGiven: formData.get("consentGiven")?.toString() === "true",
        websiteConfirm: formData.get("websiteConfirm")?.toString() ?? "",
      };
      const maybeFile = formData.get("image");
      if (maybeFile instanceof File && maybeFile.size > 0) {
        uploadedFile = maybeFile;
      }
    } else {
      rawPayload = (await request.json()) as Record<string, unknown>;
    }

    const parsed = createSubmissionSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid submission data.",
          fieldErrors: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Honeypot bot check
    if (data.websiteConfirm && data.websiteConfirm.length > 0) {
      return NextResponse.json(
        { error: "Submission rejected." },
        { status: 400 }
      );
    }

    const title = sanitizePlainText(data.title, 180);
    const description = sanitizePlainText(data.description, 5000);

    // Spam pattern detection
    const spamCheck = detectSpamSignals(title, description);
    if (spamCheck.isSpam) {
      return NextResponse.json(
        { error: spamCheck.reason || "Submission flagged by spam safeguards." },
        { status: 400 }
      );
    }

    // Rate limiting (DB-backed + hashed fingerprint without storing raw IP)
    const ip = extractClientIp(request);
    const ua = request.headers.get("user-agent") || "";
    const fingerprint = hashFingerprint(ip, ua);

    const { data: settingsRows } = await admin
      .from("platform_settings")
      .select("key, value")
      .in("key", ["rate_limit_max_submissions_per_hour", "ai_auto_process"]);

    let maxPerHour = 5;
    let aiAutoProcess = true;
    for (const row of settingsRows || []) {
      if (
        row.key === "rate_limit_max_submissions_per_hour" &&
        Number.isFinite(Number(row.value))
      ) {
        maxPerHour = Math.max(1, Number(row.value));
      }
      if (row.key === "ai_auto_process") {
        aiAutoProcess = row.value === true || row.value === "true";
      }
    }

    const rate = await checkAndRecordRateLimit(
      `submit:${fingerprint}`,
      maxPerHour,
      60
    );
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error:
            "Submission rate limit reached. Please wait before submitting another report.",
        },
        { status: 429 }
      );
    }

    const countryMeta = getCountryByCode(data.countryCode);
    if (!countryMeta) {
      return NextResponse.json(
        { error: "Selected country is invalid." },
        { status: 400 }
      );
    }

    // Duplicate detection within last 24 hours
    const contentHash = computeContentHash(countryMeta.code, title, description);
    const dayAgoIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data: duplicate } = await admin
      .from("submissions")
      .select("id")
      .eq("content_hash", contentHash)
      .gte("created_at", dayAgoIso)
      .maybeSingle();

    if (duplicate) {
      return NextResponse.json(
        {
          error:
            "A nearly identical report was already submitted in this country recently.",
          code: "DUPLICATE_SUBMISSION",
        },
        { status: 409 }
      );
    }

    // Validate optional categoryId exists in DB
    let resolvedCategoryId: string | null = null;
    if (data.categoryId) {
      const { data: catRow } = await admin
        .from("categories")
        .select("id")
        .eq("id", data.categoryId)
        .eq("is_active", true)
        .maybeSingle();
      if (catRow) {
        resolvedCategoryId = catRow.id;
      }
    }

    // Validate and upload optional image safely via service_role
    let imageUrl: string | null = null;
    let imagePath: string | null = null;
    if (uploadedFile) {
      const arrayBuf = await uploadedFile.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);
      const validated = validateImageSignature(buffer, uploadedFile.type);
      if (!validated) {
        return NextResponse.json(
          {
            error:
              "Invalid image upload. Only JPEG, PNG, and WebP images up to 5MB are allowed.",
          },
          { status: 400 }
        );
      }

      const fileName = `${countryMeta.code}/${crypto.randomUUID()}.${validated.extension}`;
      const { error: uploadErr } = await admin.storage
        .from("submission-images")
        .upload(fileName, validated.buffer, {
          contentType: validated.contentType,
          upsert: false,
        });

      if (uploadErr) {
        return NextResponse.json(
          { error: "Image upload failed. Please try again without the image or contact support." },
          { status: 500 }
        );
      }

      const { data: publicUrlData } = admin.storage
        .from("submission-images")
        .getPublicUrl(fileName);
      imageUrl = publicUrlData.publicUrl;
      imagePath = fileName;
    }

    const { data: inserted, error: insertErr } = await admin
      .from("submissions")
      .insert({
        title,
        description,
        country_code: countryMeta.code,
        country_name: countryMeta.name,
        state_or_province: data.stateOrProvince?.trim() || null,
        district_or_region: data.districtOrRegion?.trim() || null,
        city: data.city?.trim() || null,
        category_id: resolvedCategoryId,
        user_selected_category_id: resolvedCategoryId,
        status: "pending",
        ai_status: "pending",
        anonymous: data.anonymous,
        public_attribution_name: data.anonymous
          ? null
          : data.publicAttributionName?.trim() || null,
        consent_given: true,
        image_url: imageUrl,
        image_path: imagePath,
        content_hash: contentHash,
        submission_fingerprint: fingerprint,
      })
      .select("id, country_code, country_name, created_at")
      .single();

    if (insertErr || !inserted) {
      return NextResponse.json(
        { error: "Could not save submission to the database." },
        { status: 500 }
      );
    }

    let aiResult: {
      aiStatus: "pending" | "completed" | "failed";
      categorySlug?: string;
      error?: string;
    } = { aiStatus: "pending" };

    if (aiAutoProcess) {
      const processed = await processSubmissionAI(inserted.id, {
        preserveManualCategory: false,
      });
      aiResult = {
        aiStatus: processed.aiStatus,
        categorySlug: processed.categorySlug,
        error: processed.error,
      };
    }

    return NextResponse.json(
      {
        success: true,
        submissionId: inserted.id,
        countryCode: inserted.country_code,
        countryName: inserted.country_name,
        createdAt: inserted.created_at,
        aiStatus: aiResult.aiStatus,
        aiCategorySlug: aiResult.categorySlug ?? null,
        aiMessage:
          aiResult.aiStatus === "completed"
            ? "Your report was saved and analyzed by AI categorization."
            : "Your report was safely saved. AI categorization is queued for processing.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unexpected error while saving submission." },
      { status: 500 }
    );
  }
}
