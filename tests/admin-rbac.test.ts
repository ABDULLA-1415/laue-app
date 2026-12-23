import { describe, expect, it } from "vitest";
import { evaluateAdminAccess } from "@/lib/auth/admin";

describe("Administrator Allowlist & Role-Based Access Control", () => {
  const superAdmin = {
    id: "adm-1",
    auth_user_id: "uid-1",
    email: "founder@laue.org",
    role: "SUPER_ADMIN" as const,
    is_active: true,
  };

  const standardAdmin = {
    id: "adm-2",
    auth_user_id: "uid-2",
    email: "analyst@laue.org",
    role: "ADMIN" as const,
    is_active: true,
  };

  it("denies logged-out visitors and unverified emails", () => {
    expect(
      evaluateAdminAccess({
        authenticatedUserId: null,
        authenticatedEmail: null,
        emailVerified: false,
        adminRecord: superAdmin,
      })
    ).toEqual({ allowed: false, reason: "unauthenticated" });

    expect(
      evaluateAdminAccess({
        authenticatedUserId: "uid-1",
        authenticatedEmail: "founder@laue.org",
        emailVerified: false,
        adminRecord: superAdmin,
      })
    ).toEqual({ allowed: false, reason: "unverified_email" });
  });

  it("denies ordinary signed-in users not on the admin_users allowlist", () => {
    expect(
      evaluateAdminAccess({
        authenticatedUserId: "uid-random",
        authenticatedEmail: "citizen@gmail.com",
        emailVerified: true,
        adminRecord: null,
      })
    ).toEqual({ allowed: false, reason: "not_allowlisted" });
  });

  it("denies suspended admin accounts and auth UID mismatches", () => {
    expect(
      evaluateAdminAccess({
        authenticatedUserId: "uid-2",
        authenticatedEmail: "analyst@laue.org",
        emailVerified: true,
        adminRecord: { ...standardAdmin, is_active: false },
      })
    ).toEqual({ allowed: false, reason: "inactive" });

    expect(
      evaluateAdminAccess({
        authenticatedUserId: "uid-hijack",
        authenticatedEmail: "analyst@laue.org",
        emailVerified: true,
        adminRecord: standardAdmin,
      })
    ).toEqual({ allowed: false, reason: "auth_uid_mismatch" });
  });

  it("enforces SUPER_ADMIN isolation over ADMIN accounts", () => {
    expect(
      evaluateAdminAccess({
        authenticatedUserId: "uid-2",
        authenticatedEmail: "analyst@laue.org",
        emailVerified: true,
        adminRecord: standardAdmin,
        requiredRole: "SUPER_ADMIN",
      })
    ).toEqual({ allowed: false, reason: "insufficient_role" });

    expect(
      evaluateAdminAccess({
        authenticatedUserId: "uid-1",
        authenticatedEmail: "founder@laue.org",
        emailVerified: true,
        adminRecord: superAdmin,
        requiredRole: "SUPER_ADMIN",
      })
    ).toEqual({ allowed: true });
  });
});
