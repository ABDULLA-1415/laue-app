import { describe, expect, it } from "vitest";
import { renderReportCsv } from "@/lib/reports/csv";
import { normalizeToWinAnsi, renderReportPdf } from "@/lib/reports/pdf";
import type { ReportRecord } from "@/lib/types";

const sampleReport: ReportRecord = {
  id: "rep-1",
  title: "India — Water & Sanitation Civic Brief — Q4 2026 🇮🇳",
  country_code: "IN",
  country_name: "India",
  category_id: null,
  location: "Pune, Maharashtra",
  state_or_province: "Maharashtra",
  district_or_region: "Pune",
  city: "Pune",
  summary:
    "Aggregated user-submitted reports indicate recurring irregular drinking water schedules across wards.",
  observations: "Two recurring clusters identified across Pune District.",
  limitations: "User-submitted reports; not verified population prevalence.",
  total_submissions: 14,
  reporting_period: "2026-10-01 to 2026-12-20",
  period_start: "2026-10-01",
  period_end: "2026-12-20",
  report_data: {
    categoryBreakdown: [
      { name: "Water and Sanitation", count: 10 },
      { name: "Infrastructure", count: 4 },
    ],
    geographicBreakdown: [{ label: "Pune, Pune, Maharashtra", count: 14 }],
    topProblemGroups: [
      {
        id: "grp-1",
        title: "Irregular municipal water pressure",
        summary: "Reported low pressure in morning supply windows.",
        submission_count: 8,
        scope: "city",
        locationLabel: "Pune, Maharashtra, India",
      },
    ],
    filtersApplied: {
      countryCode: "IN",
      countryName: "India",
      stateOrProvince: "Maharashtra",
      districtOrRegion: "Pune",
      city: "Pune",
      categoryName: null,
      periodStart: "2026-10-01",
      periodEnd: "2026-12-20",
    },
  },
  ai_narrative_generated: false,
  status: "reviewed",
  created_by: "adm-1",
  reviewed_by: "adm-1",
  created_at: "2026-12-20T10:00:00.000Z",
  updated_at: "2026-12-20T10:00:00.000Z",
};

describe("PDF & CSV Report Export", () => {
  it("renders a valid binary PDF even when titles include Unicode/emoji symbols", async () => {
    expect(normalizeToWinAnsi("Hello — World 🇮🇳")).toContain("Hello - World");
    const pdfBytes = await renderReportPdf(sampleReport);
    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.length).toBeGreaterThan(1000);
    const header = Buffer.from(pdfBytes.slice(0, 5)).toString("ascii");
    expect(header).toBe("%PDF-");
  });

  it("renders UTF-8 BOM CSV with category and geographic sections", () => {
    const csv = renderReportCsv(sampleReport);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("Category Breakdown,Water and Sanitation,10");
    expect(csv).toContain("Geographic Distribution,\"Pune, Pune, Maharashtra\",14");
    expect(csv).toContain("Irregular municipal water pressure");
  });
});
