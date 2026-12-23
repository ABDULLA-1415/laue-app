import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminUsersManager } from "@/components/admin/admin-users-manager";
import { requireAdminPage } from "@/lib/auth/admin";
import { getAdminUsersList } from "@/lib/data/admin-queries";

async function AdminUsersContent() {
  const [session, users] = await Promise.all([
    requireAdminPage("SUPER_ADMIN"),
    getAdminUsersList(),
  ]);

  return (
    <AdminShell
      adminEmail={session.adminUser.email}
      adminRole={session.adminUser.role}
      adminName={session.adminUser.full_name}
    >
      <AdminUsersManager
        users={users}
        currentAdminId={session.adminUser.id}
      />
    </AdminShell>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-neutral-500">Loading admin allowlist...</div>}>
      <AdminUsersContent />
    </Suspense>
  );
}
