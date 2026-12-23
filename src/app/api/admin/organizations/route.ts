import { NextResponse } from "next/server";
import { requireAdminApi, writeAuditLog } from "@/lib/auth/admin";
import { getCountryDisplayName } from "@/lib/countries";
import { getAdminReportsAndOrganizations } from "@/lib/data/admin-queries";
import { createAdminClient } from "@/lib/supabase/admin";
import { organizationInputSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const data = await getAdminReportsAndOrganizations();
  return NextResponse.json({ organizations: data.organizations });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  try {
    const body = await request.json();
    const parsed = organizationInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid organization input." },
        { status: 400 }
      );
    }

    const countryCode = parsed.data.countryCode.toUpperCase();
    const countryName = getCountryDisplayName(countryCode);

    const { data: org, error } = await admin
      .from("organizations")
      .insert({
        name: parsed.data.name,
        organization_type: parsed.data.organizationType,
        country_code: countryCode,
        country_name: countryName,
        location: parsed.data.location?.trim() || null,
        geographic_coverage: parsed.data.geographicCoverage?.trim() || null,
        contact_information: parsed.data.contactInformation,
        website: parsed.data.website?.trim() || null,
      })
      .select("*")
      .single();

    if (error || !org) {
      return NextResponse.json(
        { error: error?.message || "Could not create organization." },
        { status: 400 }
      );
    }

    if (parsed.data.categoryIds.length > 0) {
      await admin.from("organization_categories").insert(
        parsed.data.categoryIds.map((catId) => ({
          organization_id: org.id,
          category_id: catId,
        }))
      );
    }

    await writeAuditLog({
      adminUserId: auth.session.adminUser.id,
      action: "organization.create",
      entityType: "organization",
      entityId: org.id,
      metadata: { name: org.name, countryCode },
    });

    return NextResponse.json({ organization: org }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request JSON." }, { status: 400 });
  }
}
