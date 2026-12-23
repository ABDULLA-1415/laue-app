import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { CategoriesManager } from "@/components/admin/categories-manager";
import { requireAdminPage } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import type { CategoryRecord } from "@/lib/types";

async function CategoriesContent() {
  const session = await requireAdminPage();
  const admin = createAdminClient();

  let categories: CategoryRecord[] = [];
  const countsByCategory: Record<string, number> = {};

  if (admin) {
    const [{ data: cats }, { data: subs }] = await Promise.all([
      admin.from("categories").select("*").order("sort_order", { ascending: true }),
      admin.from("submissions").select("category_id").limit(5000),
    ]);
    categories = (cats || []) as CategoryRecord[];
    for (const s of subs || []) {
      if (s.category_id) {
        countsByCategory[s.category_id] =
          (countsByCategory[s.category_id] || 0) + 1;
      }
    }
  }

  return (
    <AdminShell
      adminEmail={session.adminUser.email}
      adminRole={session.adminUser.role}
      adminName={session.adminUser.full_name}
    >
      <CategoriesManager
        categories={categories}
        countsByCategory={countsByCategory}
        adminRole={session.adminUser.role}
      />
    </AdminShell>
  );
}

export default function AdminCategoriesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-neutral-500">Loading categories...</div>}>
      <CategoriesContent />
    </Suspense>
  );
}
