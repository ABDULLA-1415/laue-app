import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { ReportsManager } from "@/components/admin/reports-manager";
import { requireAdminPage } from "@/lib/auth/admin";
import { getAdminReportsAndOrganizations } from "@/lib/data/admin-queries";

async function ReportsContent() {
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
      <ReportsManager
        reports={data.reports}
        organizations={data.organizations}
        categories={data.categories}
      />
    </AdminShell>
  );
}

export default function AdminReportsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-neutral-500">Loading reports...</div>}>
      <ReportsContent />
    </Suspense>
  );
}
