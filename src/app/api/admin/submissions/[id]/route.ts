import { NextResponse } from "next/server";
import { requireAdminApi, writeAuditLog } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { adminUpdateSubmissionSchema } from "@/lib/validation";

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
    const parsed = adminUpdateSubmissionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload." },
        { status: 400 }
      );
    }

    const updateFields: Record<string, unknown> = {};
    if (parsed.data.status !== undefined) {
      updateFields.status = parsed.data.status;
      updateFields.reviewed_by = auth.session.adminUser.id;
      updateFields.reviewed_at = new Date().toISOString();
    }
    if (parsed.data.categoryId !== undefined) {
      updateFields.category_id = parsed.data.categoryId;
    }
    if (parsed.data.aiSummary !== undefined) {
      updateFields.ai_summary = parsed.data.aiSummary;
    }
    if (parsed.data.problemGroupId !== undefined) {
      updateFields.problem_group_id = parsed.data.problemGroupId;
    }

    if (Object.keys(updateFields).length === 0) {
      return NextResponse.json({ error: "No fields provided to update." }, { status: 400 });
    }

    const { data, error } = await admin
      .from("submissions")
      .update(updateFields)
      .eq("id", id)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Submission not found." },
        { status: 404 }
      );
    }

    await writeAuditLog({
      adminUserId: auth.session.adminUser.id,
      action: "submission.update",
      entityType: "submission",
      entityId: id,
      metadata: updateFields,
    });

    return NextResponse.json({ submission: data });
  } catch {
    return NextResponse.json({ error: "Invalid request JSON." }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("SUPER_ADMIN");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { error } = await admin.from("submissions").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await writeAuditLog({
    adminUserId: auth.session.adminUser.id,
    action: "submission.delete",
    entityType: "submission",
    entityId: id,
  });

  return NextResponse.json({ deleted: true });
}
