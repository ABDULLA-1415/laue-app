"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import type { AdminRole, CategoryRecord } from "@/lib/types";
import { CategoryIcon } from "@/components/category-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";

export function CategoriesManager({
  categories,
  countsByCategory,
  adminRole,
}: {
  categories: CategoryRecord[];
  countsByCategory: Record<string, number>;
  adminRole: AdminRole;
}) {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [icon, setIcon] = React.useState("layers");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const isSuperAdmin = adminRole === "SUPER_ADMIN";

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          icon,
          isActive: true,
          sortOrder: categories.length + 1,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to add category.");
        return;
      }
      setName("");
      setDescription("");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(cat: CategoryRecord) {
    setError(null);
    const res = await fetch(`/api/admin/categories/${cat.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !cat.is_active }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d.error || "Update failed.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-neutral-950">
          Categories
        </h1>
        <p className="text-sm text-neutral-600">
          Active categories are dynamically shared with the public submission
          form and AI categorization prompt.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-900">
          {error}
        </div>
      )}

      {isSuperAdmin && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add New Category</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  required
                  placeholder="Category name (e.g., Housing & Shelter)"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <Select value={icon} onChange={(e) => setIcon(e.target.value)}>
                  <option value="layers">Layers</option>
                  <option value="building-2">Infrastructure / Building</option>
                  <option value="heart-pulse">Healthcare</option>
                  <option value="graduation-cap">Education</option>
                  <option value="leaf">Environment</option>
                  <option value="bus">Transportation</option>
                  <option value="landmark">Public Services</option>
                  <option value="briefcase">Employment</option>
                  <option value="droplets">Water &amp; Sanitation</option>
                  <option value="shield-alert">Safety</option>
                </Select>
              </div>
              <Textarea
                required
                rows={2}
                placeholder="Describe what problems belong in this category..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Add Category
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {categories.map((cat) => (
          <Card key={cat.id}>
            <CardContent className="p-5 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50 shrink-0">
                  <CategoryIcon icon={cat.icon} />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-sm font-semibold text-neutral-950">
                      {cat.name}
                    </h3>
                    <Badge variant={cat.is_active ? "success" : "outline"}>
                      {cat.is_active ? "Active" : "Disabled"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-neutral-600">
                    {cat.description}
                  </p>
                  <p className="mt-2 font-mono text-[11px] text-neutral-400">
                    {countsByCategory[cat.id] ?? 0} submission(s) • slug: {cat.slug}
                  </p>
                </div>
              </div>
              {isSuperAdmin && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => toggleActive(cat)}
                >
                  {cat.is_active ? "Disable" : "Enable"}
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
