import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { AiInsightsClient } from "@/components/admin/ai-insights-client";
import { requireAdminPage } from "@/lib/auth/admin";
import { getAdminInsightsData } from "@/lib/data/admin-queries";

async function AiInsightsContent({
  searchParams,
}: {
  searchParams: Promise<{ country?: string }>;
}) {
  const [session, sp] = await Promise.all([requireAdminPage(), searchParams]);
  const insights = await getAdminInsightsData(sp.country);

  return (
    <AdminShell
      adminEmail={session.adminUser.email}
      adminRole={session.adminUser.role}
      adminName={session.adminUser.full_name}
    >
      <AiInsightsClient
        groups={insights?.groups || []}
        pendingOrFailed={insights?.pendingOrFailedAi || []}
        crossCountryComparison={insights?.crossCountryComparison || []}
        locationHotspots={insights?.locationHotspots || []}
      />
    </AdminShell>
  );
}

export default function AdminAiInsightsPage({
  searchParams,
}: {
  searchParams: Promise<{ country?: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-neutral-500">Loading AI insights...</div>}>
      <AiInsightsContent searchParams={searchParams} />
    </Suspense>
  );
}
