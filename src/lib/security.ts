import crypto from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

const inMemoryRateBuckets = new Map<string, number[]>();

export function extractClientIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

export function hashFingerprint(ip: string, userAgent: string): string {
  const salt =
    process.env.SUBMISSION_IP_SALT || "laue-default-dev-salt-replace-in-prod";
  return crypto
    .createHmac("sha256", salt)
    .update(`${ip}|${userAgent.slice(0, 120)}`)
    .digest("hex");
}

export function computeContentHash(
  countryCode: string,
  title: string,
  description: string
): string {
  const normalized = `${countryCode.toUpperCase()}|${title
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()}|${description.toLowerCase().replace(/\s+/g, " ").trim()}`;
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

export function detectSpamSignals(
  title: string,
  description: string
): { isSpam: boolean; reason?: string } {
  const combined = `${title} ${description}`;
  const urlMatches = combined.match(/https?:\/\/|www\./gi) || [];
  if (urlMatches.length > 2) {
    return {
      isSpam: true,
      reason: "Submissions may not contain excessive external links.",
    };
  }
  // Repeated identical character flood check (e.g. "aaaaaaaaaaaaaaa")
  if (/(.)\1{14,}/.test(combined)) {
    return {
      isSpam: true,
      reason: "Submission contains invalid repeated character patterns.",
    };
  }
  // Require meaningful alphanumeric content
  const alnumCount = (combined.match(/[a-zA-Z0-9\p{L}]/gu) || []).length;
  if (alnumCount < 18) {
    return {
      isSpam: true,
      reason: "Please describe the problem clearly in plain text.",
    };
  }
  return { isSpam: false };
}

export async function checkAndRecordRateLimit(
  bucketKey: string,
  maxPerWindow: number,
  windowMinutes = 60
): Promise<{ allowed: boolean; remaining: number; resetMinutes: number }> {
  const now = Date.now();
  const windowMs = windowMinutes * 60 * 1000;
  const cutoffIso = new Date(now - windowMs).toISOString();

  const admin = createAdminClient();
  if (admin) {
    const { count, error } = await admin
      .from("rate_limits")
      .select("id", { count: "exact", head: true })
      .eq("bucket_key", bucketKey)
      .gte("created_at", cutoffIso);

    if (!error && typeof count === "number") {
      if (count >= maxPerWindow) {
        return {
          allowed: false,
          remaining: 0,
          resetMinutes: windowMinutes,
        };
      }
      await admin.from("rate_limits").insert({ bucket_key: bucketKey });
      // Best-effort cleanup of stale entries older than 24h
      const staleCutoff = new Date(now - 24 * 60 * 60 * 1000).toISOString();
      void admin.from("rate_limits").delete().lt("created_at", staleCutoff);

      return {
        allowed: true,
        remaining: Math.max(0, maxPerWindow - count - 1),
        resetMinutes: windowMinutes,
      };
    }
  }

  // Fallback sliding-window rate limiter in memory (used in tests or when DB unavailable)
  const existing = (inMemoryRateBuckets.get(bucketKey) || []).filter(
    (ts) => ts > now - windowMs
  );
  if (existing.length >= maxPerWindow) {
    inMemoryRateBuckets.set(bucketKey, existing);
    return {
      allowed: false,
      remaining: 0,
      resetMinutes: windowMinutes,
    };
  }
  existing.push(now);
  inMemoryRateBuckets.set(bucketKey, existing);
  return {
    allowed: true,
    remaining: Math.max(0, maxPerWindow - existing.length),
    resetMinutes: windowMinutes,
  };
}

export function resetInMemoryRateLimitsForTest() {
  inMemoryRateBuckets.clear();
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export interface ValidatedImageUpload {
  buffer: Buffer;
  contentType: "image/jpeg" | "image/png" | "image/webp";
  extension: "jpg" | "png" | "webp";
}

export function validateImageSignature(
  buffer: Buffer,
  declaredMime: string
): ValidatedImageUpload | null {
  if (!ALLOWED_MIME_TYPES.has(declaredMime)) return null;
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) return null;

  // JPEG: FF D8 FF
  if (
    declaredMime === "image/jpeg" &&
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { buffer, contentType: "image/jpeg", extension: "jpg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    declaredMime === "image/png" &&
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { buffer, contentType: "image/png", extension: "png" };
  }

  // WebP: RIFF....WEBP
  if (
    declaredMime === "image/webp" &&
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return { buffer, contentType: "image/webp", extension: "webp" };
  }

  return null;
}
