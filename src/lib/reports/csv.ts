import { escapeCsvCell } from "@/lib/utils";
import type { ReportRecord } from "@/lib/types";

export function renderReportCsv(report: ReportRecord): string {
  const rows: string[][] = [];

  rows.push(["Section", "Metric / Label", "Value / Count", "Details"]);
  rows.push(["Report Metadata", "Title", report.title, ""]);
  rows.push(["Report Metadata", "Scope", report.country_name, report.country_code || "ALL"]);
  rows.push(["Report Metadata", "Location Filter", report.location || report.country_name, ""]);
  rows.push(["Report Metadata", "Reporting Period", report.reporting_period, ""]);
  rows.push(["Report Metadata", "Total Submissions", String(report.total_submissions), ""]);
  rows.push(["Report Metadata", "Status", report.status, ""]);
  rows.push(["Report Metadata", "AI Narrative Generated", report.ai_narrative_generated ? "Yes" : "No", ""]);
  rows.push(["Report Narrative", "Executive Summary", report.summary, ""]);
  rows.push(["Report Narrative", "Observations", report.observations, ""]);
  rows.push(["Report Narrative", "Data Limitations", report.limitations, ""]);

  for (const cat of report.report_data?.categoryBreakdown || []) {
    rows.push(["Category Breakdown", cat.name, String(cat.count), ""]);
  }

  for (const geo of report.report_data?.geographicBreakdown || []) {
    rows.push(["Geographic Distribution", geo.label, String(geo.count), ""]);
  }

  for (const grp of report.report_data?.topProblemGroups || []) {
    rows.push([
      "Recurring Problem Group",
      grp.title,
      String(grp.submission_count),
      `${grp.locationLabel} — ${grp.summary}`,
    ]);
  }

  const csvBody = rows
    .map((line) => line.map((cell) => escapeCsvCell(cell)).join(","))
    .join("\r\n");

  // UTF-8 BOM ensures clean display in Excel worldwide
  return `\uFEFF${csvBody}`;
}
