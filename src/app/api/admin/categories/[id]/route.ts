import { NextResponse } from "next/server";
import { requireAdminApi, writeAuditLog } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { categoryInputSchema } from "@/lib/validation";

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
    const parsed = categoryInputSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid category update." },
        { status: 400 }
      );
    }

    const updateObj: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) updateObj.name = parsed.data.name;
    if (parsed.data.description !== undefined)
      updateObj.description = parsed.data.description;
    if (parsed.data.icon !== undefined) updateObj.icon = parsed.data.icon;
    if (parsed.data.isActive !== undefined)
      updateObj.is_active = parsed.data.isActive;
    if (parsed.data.sortOrder !== undefined)
      updateObj.sort_order = parsed.data.sortOrder;

    const { data, error } = await admin
      .from("categories")
      .update(updateObj)
      .eq("id", id)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Category not found." },
        { status: 404 }
      );
    }

    await writeAuditLog({
      adminUserId: auth.session.adminUser.id,
      action: "category.update",
      entityType: "category",
      entityId: id,
      metadata: updateObj,
    });

    return NextResponse.json({ category: data });
  } catch {
    return NextResponse.json({ error: "Invalid request JSON." }, { status: 400 });
  }
}
