import { NextResponse } from "next/server";
import { requireAdminApi, writeAuditLog } from "@/lib/auth/admin";
import { getCountryDisplayName } from "@/lib/countries";
import { createAdminClient } from "@/lib/supabase/admin";
import { organizationInputSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  try {
    const body = await request.json();
    const parsed = organizationInputSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid organization update." },
        { status: 400 }
      );
    }

    const updateObj: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) updateObj.name = parsed.data.name;
    if (parsed.data.organizationType !== undefined)
      updateObj.organization_type = parsed.data.organizationType;
    if (parsed.data.countryCode !== undefined) {
      updateObj.country_code = parsed.data.countryCode.toUpperCase();
      updateObj.country_name = getCountryDisplayName(parsed.data.countryCode);
    }
    if (parsed.data.location !== undefined)
      updateObj.location = parsed.data.location || null;
    if (parsed.data.geographicCoverage !== undefined)
      updateObj.geographic_coverage = parsed.data.geographicCoverage || null;
    if (parsed.data.contactInformation !== undefined)
      updateObj.contact_information = parsed.data.contactInformation;
    if (parsed.data.website !== undefined)
      updateObj.website = parsed.data.website || null;

    if (Object.keys(updateObj).length > 0) {
      const { error } = await admin
        .from("organizations")
        .update(updateObj)
        .eq("id", id);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
    }

    if (parsed.data.categoryIds !== undefined) {
      await admin
        .from("organization_categories")
        .delete()
        .eq("organization_id", id);
      if (parsed.data.categoryIds.length > 0) {
        await admin.from("organization_categories").insert(
          parsed.data.categoryIds.map((catId) => ({
            organization_id: id,
            category_id: catId,
          }))
        );
      }
    }

    await writeAuditLog({
      adminUserId: auth.session.adminUser.id,
      action: "organization.update",
      entityType: "organization",
      entityId: id,
    });

    return NextResponse.json({ updated: true });
  } catch {
    return NextResponse.json({ error: "Invalid request JSON." }, { status: 400 });
  }
}

export async function DELETE(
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

  const { error } = await admin.from("organizations").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await writeAuditLog({
    adminUserId: auth.session.adminUser.id,
    action: "organization.delete",
    entityType: "organization",
    entityId: id,
  });

  return NextResponse.json({ deleted: true });
}
