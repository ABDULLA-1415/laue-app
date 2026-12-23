"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Shield, Trash2 } from "lucide-react";
import type { AdminRole, AdminUserRecord } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { formatDateShort } from "@/lib/utils";

export function AdminUsersManager({
  users,
  currentAdminId,
}: {
  users: AdminUserRecord[];
  currentAdminId: string;
}) {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [fullName, setFullName] = React.useState("");
  const [role, setRole] = React.useState<AdminRole>("ADMIN");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, fullName, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to authorize administrator.");
        return;
      }
      setEmail("");
      setFullName("");
      setRole("ADMIN");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function updateAdmin(
    id: string,
    patch: { role?: AdminRole; isActive?: boolean }
  ) {
    setError(null);
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Update failed.");
      return;
    }
    router.refresh();
  }

  async function removeAdmin(id: string) {
    if (!confirm("Remove this email from the administrator allowlist?")) return;
    setError(null);
    const res = await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Removal failed.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-neutral-950">
          Administrator Allowlist
        </h1>
        <p className="text-sm text-neutral-600">
          Only email addresses listed here with active status can access the
          private LAUE workspace. Only SUPER_ADMIN accounts can authorize or
          revoke administrators.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-900">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Shield className="h-4 w-4 text-blue-600" />
            Authorize Administrator Email
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleAdd}
            className="grid grid-cols-1 gap-3 sm:grid-cols-4"
          >
            <Input
              type="email"
              required
              placeholder="colleague@organization.org"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              placeholder="Full name (optional)"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <Select
              value={role}
              onChange={(e) => setRole(e.target.value as AdminRole)}
            >
              <option value="ADMIN">ADMIN</option>
              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
            </Select>
            <Button type="submit" disabled={saving}>
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Authorize Email
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50/70 text-xs text-neutral-500">
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Linked Auth</th>
                  <th className="px-4 py-3 font-medium">Added</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <div className="font-medium text-neutral-950">{u.email}</div>
                      {u.full_name && (
                        <div className="text-xs text-neutral-500">
                          {u.full_name}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Select
                        value={u.role}
                        disabled={u.id === currentAdminId}
                        onChange={(e) =>
                          updateAdmin(u.id, { role: e.target.value as AdminRole })
                        }
                        className="h-8 w-36 text-xs"
                      >
                        <option value="ADMIN">ADMIN</option>
                        <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                      </Select>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.is_active ? "success" : "danger"}>
                        {u.is_active ? "Active" : "Suspended"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-neutral-500">
                      {u.auth_user_id ? "Verified & Bound" : "Pending First Sign-In"}
                    </td>
                    <td className="px-4 py-3 text-xs text-neutral-500">
                      {formatDateShort(u.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      {u.id !== currentAdminId && (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              updateAdmin(u.id, { isActive: !u.is_active })
                            }
                          >
                            {u.is_active ? "Suspend" : "Activate"}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            onClick={() => removeAdmin(u.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
