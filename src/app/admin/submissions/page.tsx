import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { SubmissionsManager } from "@/components/admin/submissions-manager";
import { requireAdminPage } from "@/lib/auth/admin";
import { GLOBAL_COUNTRY_CODE } from "@/lib/countries";
import { getAdminSubmissions } from "@/lib/data/admin-queries";

async function SubmissionsContent({
  searchParams,
}: {
  searchParams: Promise<{
    country?: string;
    categoryId?: string;
    status?: string;
    aiStatus?: string;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: string;
  }>;
}) {
  const [session, sp] = await Promise.all([requireAdminPage(), searchParams]);
  const data = await getAdminSubmissions({
    country: sp.country,
    categoryId: sp.categoryId,
    status: sp.status,
    aiStatus: sp.aiStatus,
    search: sp.search,
    dateFrom: sp.dateFrom,
    dateTo: sp.dateTo,
    page: Number(sp.page || "1"),
  });

  return (
    <AdminShell
      adminEmail={session.adminUser.email}
      adminRole={session.adminUser.role}
      adminName={session.adminUser.full_name}
    >
      <SubmissionsManager
        initialItems={data.items}
        total={data.total}
        categories={data.categories}
        adminRole={session.adminUser.role}
        initialFilters={{
          country: sp.country?.toUpperCase() || GLOBAL_COUNTRY_CODE,
          categoryId: sp.categoryId || "",
          status: sp.status || "",
          aiStatus: sp.aiStatus || "",
          search: sp.search || "",
          dateFrom: sp.dateFrom || "",
          dateTo: sp.dateTo || "",
        }}
      />
    </AdminShell>
  );
}

export default function AdminSubmissionsPage({
  searchParams,
}: {
  searchParams: Promise<{
    country?: string;
    categoryId?: string;
    status?: string;
    aiStatus?: string;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: string;
  }>;
}) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-neutral-500">Loading submissions...</div>}>
      <SubmissionsContent searchParams={searchParams} />
    </Suspense>
  );
}
