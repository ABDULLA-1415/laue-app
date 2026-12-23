import { describe, expect, it } from "vitest";
import { createSubmissionSchema } from "@/lib/validation";
import {
  checkAndRecordRateLimit,
  computeContentHash,
  detectSpamSignals,
  resetInMemoryRateLimitsForTest,
  validateImageSignature,
} from "@/lib/security";
import { escapeCsvCell } from "@/lib/utils";

describe("Submission Validation, Anti-Spam & Security Guards", () => {
  it("accepts a valid anonymous submission and rejects fake ALL country code", () => {
    const valid = createSubmissionSchema.safeParse({
      title: "Severe water disruption in Indiranagar sector",
      description:
        "Piped drinking water supply has been interrupted for six consecutive days across multiple lanes.",
      countryCode: "IN",
      stateOrProvince: "Karnataka",
      districtOrRegion: "Bengaluru Urban",
      city: "Bengaluru",
      anonymous: true,
      consentGiven: true,
    });
    expect(valid.success).toBe(true);

    const fakeCountry = createSubmissionSchema.safeParse({
      title: "Valid issue title here",
      description: "Detailed problem description exceeding twenty characters.",
      countryCode: "ALL",
      anonymous: true,
      consentGiven: true,
    });
    expect(fakeCountry.success).toBe(false);
  });

  it("rejects submissions without consent or with honeypot populated", () => {
    const noConsent = createSubmissionSchema.safeParse({
      title: "Broken street lights on main road",
      description: "All street lights along the corridor have failed for weeks.",
      countryCode: "IN",
      consentGiven: false,
    });
    expect(noConsent.success).toBe(false);

    const botHoneypot = createSubmissionSchema.safeParse({
      title: "Broken street lights on main road",
      description: "All street lights along the corridor have failed for weeks.",
      countryCode: "IN",
      consentGiven: true,
      websiteConfirm: "https://spam.example",
    });
    expect(botHoneypot.success).toBe(false);
  });

  it("detects link-flood and character-flood spam patterns", () => {
    expect(
      detectSpamSignals(
        "Check these links",
        "Visit https://a.com https://b.com https://c.com right now!"
      ).isSpam
    ).toBe(true);

    expect(
      detectSpamSignals("Broken road", "aaaaaaaaaaaaaaaaaaaa problem report").isSpam
    ).toBe(true);

    expect(
      detectSpamSignals(
        "Overflowing municipal drain",
        "Storm drains near the market have remained blocked since Tuesday."
      ).isSpam
    ).toBe(false);
  });

  it("enforces hourly rate limits cleanly", async () => {
    resetInMemoryRateLimitsForTest();
    const bucket = "submit:test-fingerprint";
    expect((await checkAndRecordRateLimit(bucket, 2, 60)).allowed).toBe(true);
    expect((await checkAndRecordRateLimit(bucket, 2, 60)).allowed).toBe(true);
    expect((await checkAndRecordRateLimit(bucket, 2, 60)).allowed).toBe(false);
  });

  it("validates image magic bytes and rejects spoofed MIME files", () => {
    const fakePng = Buffer.from("<script>alert(1)</script>");
    expect(validateImageSignature(fakePng, "image/png")).toBeNull();

    const realPngHeader = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00,
    ]);
    const validPng = validateImageSignature(realPngHeader, "image/png");
    expect(validPng?.extension).toBe("png");
  });

  it("produces consistent content hashes and prevents CSV formula injection", () => {
    const h1 = computeContentHash("IN", "Water  shortage", "No water in ward 4");
    const h2 = computeContentHash("in", "water shortage", "no water in ward 4");
    expect(h1).toBe(h2);

    expect(escapeCsvCell("=CMD('calc')")).toBe("'=CMD('calc')");
    expect(escapeCsvCell("+SUM(A1:A2)")).toBe("'+SUM(A1:A2)");
  });
});
