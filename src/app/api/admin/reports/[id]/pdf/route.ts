import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { renderReportPdf } from "@/lib/reports/pdf";
import { slugify } from "@/lib/utils";
import type { ReportRecord } from "@/lib/types";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data: report, error } = await admin
    .from("reports")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !report) {
    return NextResponse.json({ error: "Report not found." }, { status: 404 });
  }

  const pdfBytes = await renderReportPdf(report as ReportRecord);
  const filename = `${slugify(report.title) || "laue-report"}.pdf`;

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
