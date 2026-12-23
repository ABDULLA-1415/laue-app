import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { SettingsManager } from "@/components/admin/settings-manager";
import { requireAdminPage } from "@/lib/auth/admin";
import { getPlatformSettings } from "@/lib/data/admin-queries";
import { getSystemIntegrationStatus } from "@/lib/env";

async function SettingsContent() {
  const [session, settings] = await Promise.all([
    requireAdminPage(),
    getPlatformSettings(),
  ]);

  return (
    <AdminShell
      adminEmail={session.adminUser.email}
      adminRole={session.adminUser.role}
      adminName={session.adminUser.full_name}
    >
      <SettingsManager
        initialSettings={settings}
        adminRole={session.adminUser.role}
        integrationStatus={getSystemIntegrationStatus()}
      />
    </AdminShell>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-neutral-500">Loading settings...</div>}>
      <SettingsContent />
    </Suspense>
  );
}
