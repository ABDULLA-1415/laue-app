import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { OrganizationsManager } from "@/components/admin/organizations-manager";
import { requireAdminPage } from "@/lib/auth/admin";
import { getAdminReportsAndOrganizations } from "@/lib/data/admin-queries";

async function OrganizationsContent() {
  const [session, data] = await Promise.all([
    requireAdminPage(),
    getAdminReportsAndOrganizations(),
  ]);

  return (
    <AdminShell
      adminEmail={session.adminUser.email}
      adminRole={session.adminUser.role}
      adminName={session.adminUser.full_name}
    >
      <OrganizationsManager
        organizations={data.organizations}
        categories={data.categories}
      />
    </AdminShell>
  );
}

export default function AdminOrganizationsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-neutral-500">Loading organizations...</div>}>
      <OrganizationsContent />
    </Suspense>
  );
}
