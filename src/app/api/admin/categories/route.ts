import { NextResponse } from "next/server";
import { requireAdminApi, writeAuditLog } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { categoryInputSchema } from "@/lib/validation";
import { slugify } from "@/lib/utils";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data } = await admin
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  return NextResponse.json({ categories: data || [] });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi("SUPER_ADMIN");
  if (!auth.ok) return auth.response;

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  try {
    const body = await request.json();
    const parsed = categoryInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid category payload." },
        { status: 400 }
      );
    }

    const slug = slugify(parsed.data.name);
    if (!slug) {
      return NextResponse.json({ error: "Invalid category name." }, { status: 400 });
    }

    const { data, error } = await admin
      .from("categories")
      .insert({
        slug,
        name: parsed.data.name,
        description: parsed.data.description,
        icon: parsed.data.icon,
        is_active: parsed.data.isActive,
        sort_order: parsed.data.sortOrder,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await writeAuditLog({
      adminUserId: auth.session.adminUser.id,
      action: "category.create",
      entityType: "category",
      entityId: data.id,
      metadata: { name: data.name, slug: data.slug },
    });

    return NextResponse.json({ category: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
