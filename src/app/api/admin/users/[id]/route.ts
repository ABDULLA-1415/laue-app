import { NextResponse } from "next/server";
import { requireAdminApi, writeAuditLog } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { adminUserUpdateSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("SUPER_ADMIN");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  try {
    const body = await request.json();
    const parsed = adminUserUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload." },
        { status: 400 }
      );
    }

    const { data: target } = await admin
      .from("admin_users")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (!target) {
      return NextResponse.json({ error: "Administrator not found." }, { status: 404 });
    }

    // Prevent removing or demoting the last active SUPER_ADMIN
    if (
      target.role === "SUPER_ADMIN" &&
      target.is_active &&
      (parsed.data.role === "ADMIN" || parsed.data.isActive === false)
    ) {
      const { count } = await admin
        .from("admin_users")
        .select("id", { count: "exact", head: true })
        .eq("role", "SUPER_ADMIN")
        .eq("is_active", true);

      if ((count ?? 0) <= 1) {
        return NextResponse.json(
          { error: "Cannot demote or deactivate the only active SUPER_ADMIN." },
          { status: 400 }
        );
      }
    }

    const updateObj: Record<string, unknown> = {};
    if (parsed.data.role !== undefined) updateObj.role = parsed.data.role;
    if (parsed.data.isActive !== undefined)
      updateObj.is_active = parsed.data.isActive;
    if (parsed.data.fullName !== undefined)
      updateObj.full_name = parsed.data.fullName;

    const { data: updated, error } = await admin
      .from("admin_users")
      .update(updateObj)
      .eq("id", id)
      .select("*")
      .single();

    if (error || !updated) {
      return NextResponse.json(
        { error: error?.message || "Update failed." },
        { status: 400 }
      );
    }

    await writeAuditLog({
      adminUserId: auth.session.adminUser.id,
      action: "admin_user.update",
      entityType: "admin_user",
      entityId: id,
      metadata: updateObj,
    });

    return NextResponse.json({ user: updated });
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
  if (id === auth.session.adminUser.id) {
    return NextResponse.json(
      { error: "You cannot delete your own active administrator account." },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data: target } = await admin
    .from("admin_users")
    .select("role, is_active")
    .eq("id", id)
    .maybeSingle();

  if (target?.role === "SUPER_ADMIN" && target.is_active) {
    const { count } = await admin
      .from("admin_users")
      .select("id", { count: "exact", head: true })
      .eq("role", "SUPER_ADMIN")
      .eq("is_active", true);

    if ((count ?? 0) <= 1) {
      return NextResponse.json(
        { error: "Cannot delete the last active SUPER_ADMIN." },
        { status: 400 }
      );
    }
  }

  const { error } = await admin.from("admin_users").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await writeAuditLog({
    adminUserId: auth.session.adminUser.id,
    action: "admin_user.delete",
    entityType: "admin_user",
    entityId: id,
  });

  return NextResponse.json({ deleted: true });
}
