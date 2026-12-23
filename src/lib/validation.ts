import { z } from "zod";
import { isValidIsoCountryCode } from "@/lib/countries";

export const createSubmissionSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(6, "Please provide a clear title (at least 6 characters).")
      .max(180, "Title cannot exceed 180 characters."),
    description: z
      .string()
      .trim()
      .min(20, "Please describe the problem in at least 20 characters.")
      .max(5000, "Description cannot exceed 5,000 characters."),
    countryCode: z
      .string()
      .trim()
      .toUpperCase()
      .refine((val) => isValidIsoCountryCode(val), {
        message: "Please select a valid country (ISO 3166-1 alpha-2).",
      }),
    stateOrProvince: z
      .string()
      .trim()
      .max(120, "State or province name is too long.")
      .optional()
      .or(z.literal("")),
    districtOrRegion: z
      .string()
      .trim()
      .max(120, "District or region name is too long.")
      .optional()
      .or(z.literal("")),
    city: z
      .string()
      .trim()
      .max(120, "City or town name is too long.")
      .optional()
      .or(z.literal("")),
    categoryId: z.string().uuid().optional().or(z.literal("")),
    anonymous: z.boolean().default(true),
    publicAttributionName: z
      .string()
      .trim()
      .max(80, "Attribution name cannot exceed 80 characters.")
      .optional()
      .or(z.literal("")),
    consentGiven: z.literal(true, {
      error: "Consent is required to include your report in public insights and reports.",
    }),
    // Anti-spam honeypot field — must stay empty
    websiteConfirm: z.string().max(0).optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (!data.anonymous && data.publicAttributionName) {
      // Optional display attribution is fine, just ensure no emails/URLs leaked accidentally
      if (/@/.test(data.publicAttributionName)) {
        ctx.addIssue({
          code: "custom",
          path: ["publicAttributionName"],
          message: "Please do not include an email address in public attribution.",
        });
      }
    }
  });

export const contactMessageSchema = z.object({
  name: z.string().trim().min(2, "Name is required.").max(120),
  email: z.email("Please enter a valid email address."),
  subject: z.string().trim().min(3, "Subject is required.").max(180),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters.")
    .max(4000),
  countryCode: z
    .string()
    .trim()
    .toUpperCase()
    .optional()
    .refine((val) => !val || val === "ALL" || isValidIsoCountryCode(val), {
      message: "Invalid country selection.",
    }),
  websiteConfirm: z.string().max(0).optional().or(z.literal("")),
});

export const adminUpdateSubmissionSchema = z.object({
  status: z.enum(["pending", "reviewed", "flagged", "archived"]).optional(),
  categoryId: z.string().uuid().nullable().optional(),
  aiSummary: z.string().trim().max(1500).nullable().optional(),
  problemGroupId: z.string().uuid().nullable().optional(),
});

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().min(5).max(400),
  icon: z.string().trim().min(2).max(40).default("layers"),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(500).default(50),
});

export const generateReportSchema = z.object({
  title: z.string().trim().min(4).max(180).optional(),
  countryCode: z
    .string()
    .trim()
    .toUpperCase()
    .optional()
    .refine((val) => !val || val === "ALL" || isValidIsoCountryCode(val), {
      message: "Invalid country code.",
    }),
  stateOrProvince: z.string().trim().max(120).optional().or(z.literal("")),
  districtOrRegion: z.string().trim().max(120).optional().or(z.literal("")),
  city: z.string().trim().max(120).optional().or(z.literal("")),
  categoryId: z.string().uuid().optional().or(z.literal("")),
  periodStart: z.string().date().optional().or(z.literal("")),
  periodEnd: z.string().date().optional().or(z.literal("")),
  reportingPeriod: z.string().trim().max(80).optional().or(z.literal("")),
});

export const organizationInputSchema = z.object({
  name: z.string().trim().min(2).max(160),
  organizationType: z.enum([
    "government_department",
    "municipality",
    "ngo",
    "research_institution",
    "community_organization",
  ]),
  countryCode: z
    .string()
    .trim()
    .toUpperCase()
    .refine((val) => isValidIsoCountryCode(val), {
      message: "Select a valid country.",
    }),
  location: z.string().trim().max(180).optional().or(z.literal("")),
  geographicCoverage: z.string().trim().max(240).optional().or(z.literal("")),
  contactInformation: z.string().trim().min(3).max(400),
  website: z
    .string()
    .trim()
    .max(300)
    .optional()
    .or(z.literal(""))
    .refine(
      (val) => {
        if (!val) return true;
        try {
          const parsed = new URL(val);
          return parsed.protocol === "https:" || parsed.protocol === "http:";
        } catch {
          return false;
        }
      },
      { message: "Website must start with https:// or http://" }
    ),
  categoryIds: z.array(z.string().uuid()).default([]),
});

export const reportOrganizationInputSchema = z.object({
  reportId: z.string().uuid(),
  organizationId: z.string().uuid(),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const updateOutreachStatusSchema = z.object({
  status: z.enum(["drafted", "reviewed", "approved", "sent", "acknowledged"]),
  notes: z.string().trim().max(1000).optional(),
});

export const adminUserInviteSchema = z.object({
  email: z.email("Valid administrator email is required.").transform((e) => e.trim().toLowerCase()),
  fullName: z.string().trim().max(120).optional().or(z.literal("")),
  role: z.enum(["SUPER_ADMIN", "ADMIN"]).default("ADMIN"),
});

export const adminUserUpdateSchema = z.object({
  role: z.enum(["SUPER_ADMIN", "ADMIN"]).optional(),
  isActive: z.boolean().optional(),
  fullName: z.string().trim().max(120).nullable().optional(),
});

export const platformSettingsSchema = z.object({
  privacy_min_group_size: z.number().int().min(1).max(25),
  rate_limit_max_submissions_per_hour: z.number().int().min(1).max(100),
  ai_auto_process: z.boolean(),
  ai_similarity_threshold: z.number().min(0.5).max(0.98),
});
