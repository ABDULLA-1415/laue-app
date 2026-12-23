import { NextResponse } from "next/server";
import { requireAdminApi, writeAuditLog } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  reportOrganizationInputSchema,
  updateOutreachStatusSchema,
} from "@/lib/validation";

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  try {
    const body = await request.json();
    const parsed = reportOrganizationInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid outreach association." },
        { status: 400 }
      );
    }

    const { data, error } = await admin
      .from("report_organizations")
      .upsert(
        {
          report_id: parsed.data.reportId,
          organization_id: parsed.data.organizationId,
          status: "drafted",
          notes: parsed.data.notes?.trim() || null,
        },
        { onConflict: "report_id,organization_id" }
      )
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Failed to associate organization." },
        { status: 400 }
      );
    }

    await writeAuditLog({
      adminUserId: auth.session.adminUser.id,
      action: "report_organization.associate",
      entityType: "report_organization",
      entityId: data.id,
      metadata: {
        reportId: parsed.data.reportId,
        organizationId: parsed.data.organizationId,
      },
    });

    return NextResponse.json({ association: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request JSON." }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  try {
    const body = (await request.json()) as { id?: string; status?: string; notes?: string };
    if (!body.id) {
      return NextResponse.json({ error: "Association id is required." }, { status: 400 });
    }

    const parsed = updateOutreachStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid status update." },
        { status: 400 }
      );
    }

    const { data: existing } = await admin
      .from("report_organizations")
      .select("*")
      .eq("id", body.id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ error: "Association not found." }, { status: 404 });
    }

    // Enforce review & approval gate before marking as sent or acknowledged
    if (
      parsed.data.status === "sent" &&
      !["approved", "sent", "acknowledged"].includes(existing.status)
    ) {
      return NextResponse.json(
        {
          error:
            "Outreach must be explicitly approved by an administrator before it can be marked as Sent.",
        },
        { status: 400 }
      );
    }

    if (
      parsed.data.status === "acknowledged" &&
      !["sent", "acknowledged"].includes(existing.status)
    ) {
      return NextResponse.json(
        {
          error:
            "Outreach can only be marked as Acknowledged after it has been Sent.",
        },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const updateObj: Record<string, unknown> = {
      status: parsed.data.status,
    };
    if (parsed.data.notes !== undefined) {
      updateObj.notes = parsed.data.notes.trim() || null;
    }
    if (parsed.data.status === "approved") {
      updateObj.approved_by = auth.session.adminUser.id;
      updateObj.approved_at = now;
    }
    if (parsed.data.status === "sent" && !existing.sent_at) {
      updateObj.sent_at = now;
    }
    if (parsed.data.status === "acknowledged" && !existing.acknowledged_at) {
      updateObj.acknowledged_at = now;
    }

    const { data: updated, error } = await admin
      .from("report_organizations")
      .update(updateObj)
      .eq("id", body.id)
      .select("*")
      .single();

    if (error || !updated) {
      return NextResponse.json(
        { error: error?.message || "Failed to update outreach status." },
        { status: 400 }
      );
    }

    await writeAuditLog({
      adminUserId: auth.session.adminUser.id,
      action: "report_organization.status_update",
      entityType: "report_organization",
      entityId: body.id,
      metadata: { from: existing.status, to: parsed.data.status },
    });

    return NextResponse.json({ association: updated });
  } catch {
    return NextResponse.json({ error: "Invalid request JSON." }, { status: 400 });
  }
}
