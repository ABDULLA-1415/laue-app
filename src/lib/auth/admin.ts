import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { AdminRole, AdminUserRecord } from "@/lib/types";

export interface VerifiedAdminSession {
  authUserId: string;
  email: string;
  adminUser: AdminUserRecord;
}

/**
 * Pure authorization predicate used by both runtime session checks and unit tests.
 */
export function evaluateAdminAccess(params: {
  authenticatedUserId: string | null;
  authenticatedEmail: string | null;
  emailVerified: boolean;
  adminRecord: Pick<AdminUserRecord, "id" | "auth_user_id" | "email" | "role" | "is_active"> | null;
  requiredRole?: AdminRole;
}): { allowed: boolean; reason?: "unauthenticated" | "unverified_email" | "not_allowlisted" | "inactive" | "auth_uid_mismatch" | "insufficient_role" } {
  const {
    authenticatedUserId,
    authenticatedEmail,
    emailVerified,
    adminRecord,
    requiredRole,
  } = params;

  if (!authenticatedUserId || !authenticatedEmail) {
    return { allowed: false, reason: "unauthenticated" };
  }
  if (!emailVerified) {
    return { allowed: false, reason: "unverified_email" };
  }
  if (!adminRecord) {
    return { allowed: false, reason: "not_allowlisted" };
  }
  if (!adminRecord.is_active) {
    return { allowed: false, reason: "inactive" };
  }
  if (
    adminRecord.email.toLowerCase() !== authenticatedEmail.trim().toLowerCase()
  ) {
    return { allowed: false, reason: "not_allowlisted" };
  }
  if (
    adminRecord.auth_user_id &&
    adminRecord.auth_user_id !== authenticatedUserId
  ) {
    return { allowed: false, reason: "auth_uid_mismatch" };
  }
  if (requiredRole === "SUPER_ADMIN" && adminRecord.role !== "SUPER_ADMIN") {
    return { allowed: false, reason: "insufficient_role" };
  }
  return { allowed: true };
}

export async function getVerifiedAdminSession(): Promise<VerifiedAdminSession | null> {
  const supabase = await createServerSupabaseClient();
  const adminClient = createAdminClient();
  if (!supabase || !adminClient) return null;

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user || !user.email) {
    return null;
  }

  const normalizedEmail = user.email.trim().toLowerCase();
  const emailVerified = Boolean(user.email_confirmed_at);

  const { data: adminRecord, error: dbError } = await adminClient
    .from("admin_users")
    .select("*")
    .eq("email", normalizedEmail)
    .maybeSingle();

  if (dbError || !adminRecord) {
    return null;
  }

  const decision = evaluateAdminAccess({
    authenticatedUserId: user.id,
    authenticatedEmail: normalizedEmail,
    emailVerified,
    adminRecord: adminRecord as AdminUserRecord,
  });

  if (!decision.allowed) {
    return null;
  }

  // Bind auth_user_id on first confirmed login and refresh last_login_at
  if (!adminRecord.auth_user_id) {
    await adminClient
      .from("admin_users")
      .update({
        auth_user_id: user.id,
        last_login_at: new Date().toISOString(),
      })
      .eq("id", adminRecord.id)
      .is("auth_user_id", null);
  }

  return {
    authUserId: user.id,
    email: normalizedEmail,
    adminUser: adminRecord as AdminUserRecord,
  };
}

export async function requireAdminPage(requiredRole?: AdminRole): Promise<VerifiedAdminSession> {
  const session = await getVerifiedAdminSession();
  if (!session) {
    redirect("/admin/login");
  }
  if (requiredRole === "SUPER_ADMIN" && session.adminUser.role !== "SUPER_ADMIN") {
    redirect("/admin/dashboard?error=forbidden");
  }
  return session;
}

export async function requireAdminApi(
  requiredRole?: AdminRole
): Promise<
  | { ok: true; session: VerifiedAdminSession }
  | { ok: false; response: NextResponse }
> {
  const session = await getVerifiedAdminSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Unauthorized. Active administrator authentication required." },
        { status: 401 }
      ),
    };
  }
  if (requiredRole === "SUPER_ADMIN" && session.adminUser.role !== "SUPER_ADMIN") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Forbidden. SUPER_ADMIN privileges required." },
        { status: 403 }
      ),
    };
  }
  return { ok: true, session };
}

export async function writeAuditLog(params: {
  adminUserId: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}) {
  const adminClient = createAdminClient();
  if (!adminClient) return;
  await adminClient.from("audit_logs").insert({
    admin_user_id: params.adminUserId,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId ?? null,
    metadata: params.metadata ?? {},
  });
}
