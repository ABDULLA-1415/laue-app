import { NextResponse } from "next/server";
import { requireAdminApi, writeAuditLog } from "@/lib/auth/admin";
import { getAdminUsersList } from "@/lib/data/admin-queries";
import { createAdminClient } from "@/lib/supabase/admin";
import { adminUserInviteSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireAdminApi("SUPER_ADMIN");
  if (!auth.ok) return auth.response;

  const users = await getAdminUsersList();
  return NextResponse.json({ users });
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
    const parsed = adminUserInviteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid administrator input." },
        { status: 400 }
      );
    }

    const email = parsed.data.email;

    // Check if auth user already exists so we can bind auth_user_id cleanly
    const { data: usersPage } = await admin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    const matchedAuth = usersPage?.users?.find(
      (u) => (u.email || "").toLowerCase() === email
    );

    const { data, error } = await admin
      .from("admin_users")
      .insert({
        email,
        full_name: parsed.data.fullName?.trim() || null,
        role: parsed.data.role,
        auth_user_id: matchedAuth?.id || null,
        is_active: true,
        invited_by: auth.session.adminUser.id,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Failed to add administrator email." },
        { status: 400 }
      );
    }

    await writeAuditLog({
      adminUserId: auth.session.adminUser.id,
      action: "admin_user.create",
      entityType: "admin_user",
      entityId: data.id,
      metadata: { email: data.email, role: data.role },
    });

    return NextResponse.json({ user: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request JSON." }, { status: 400 });
  }
}
