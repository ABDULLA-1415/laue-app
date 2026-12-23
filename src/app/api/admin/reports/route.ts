import { NextResponse } from "next/server";
import { requireAdminApi, writeAuditLog } from "@/lib/auth/admin";
import { getAdminReportsAndOrganizations } from "@/lib/data/admin-queries";
import { generateAndSaveReport } from "@/lib/reports/generate-report";
import { generateReportSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const data = await getAdminReportsAndOrganizations();
  return NextResponse.json({ reports: data.reports });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = generateReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid report parameters." },
        { status: 400 }
      );
    }

    const result = await generateAndSaveReport({
      title: parsed.data.title,
      countryCode: parsed.data.countryCode,
      stateOrProvince: parsed.data.stateOrProvince,
      districtOrRegion: parsed.data.districtOrRegion,
      city: parsed.data.city,
      categoryId: parsed.data.categoryId,
      periodStart: parsed.data.periodStart,
      periodEnd: parsed.data.periodEnd,
      reportingPeriod: parsed.data.reportingPeriod,
      createdByAdminId: auth.session.adminUser.id,
    });

    if (result.error || !result.report) {
      return NextResponse.json(
        { error: result.error || "Report generation failed." },
        { status: 400 }
      );
    }

    await writeAuditLog({
      adminUserId: auth.session.adminUser.id,
      action: "report.generate",
      entityType: "report",
      entityId: result.report.id,
      metadata: {
        countryCode: result.report.country_code,
        totalSubmissions: result.report.total_submissions,
      },
    });

    return NextResponse.json({ report: result.report }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request JSON." }, { status: 400 });
  }
}
