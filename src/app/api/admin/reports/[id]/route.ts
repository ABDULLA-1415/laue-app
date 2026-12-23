import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi, writeAuditLog } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";

const patchReportSchema = z.object({
  status: z.enum(["drafted", "reviewed", "approved"]).optional(),
  title: z.string().trim().min(4).max(180).optional(),
  summary: z.string().trim().min(10).max(4000).optional(),
  observations: z.string().trim().max(4000).optional(),
});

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
    const parsed = patchReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid report update." },
        { status: 400 }
      );
    }

    const updateFields: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.status === "reviewed" || parsed.data.status === "approved") {
      updateFields.reviewed_by = auth.session.adminUser.id;
    }

    const { data, error } = await admin
      .from("reports")
      .update(updateFields)
      .eq("id", id)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Report not found." },
        { status: 404 }
      );
    }

    await writeAuditLog({
      adminUserId: auth.session.adminUser.id,
      action: "report.update",
      entityType: "report",
      entityId: id,
      metadata: updateFields,
    });

    return NextResponse.json({ report: data });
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

  const { error } = await admin.from("reports").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await writeAuditLog({
    adminUserId: auth.session.adminUser.id,
    action: "report.delete",
    entityType: "report",
    entityId: id,
  });

  return NextResponse.json({ deleted: true });
}
