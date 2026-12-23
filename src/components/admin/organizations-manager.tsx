"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Building2, ExternalLink, Loader2, Plus, Trash2 } from "lucide-react";
import { COUNTRIES } from "@/lib/countries";
import { ORGANIZATION_TYPES } from "@/lib/constants";
import type { CategoryRecord, OrganizationRecord } from "@/lib/types";
import { CountryFlag } from "@/components/country-flag";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { isSafeHttpUrl } from "@/lib/utils";

export function OrganizationsManager({
  organizations,
  categories,
}: {
  organizations: OrganizationRecord[];
  categories: CategoryRecord[];
}) {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [organizationType, setOrganizationType] = React.useState<string>(
    "government_department"
  );
  const [countryCode, setCountryCode] = React.useState("IN");
  const [location, setLocation] = React.useState("");
  const [geographicCoverage, setGeographicCoverage] = React.useState("");
  const [contactInformation, setContactInformation] = React.useState("");
  const [website, setWebsite] = React.useState("");
  const [selectedCatIds, setSelectedCatIds] = React.useState<string[]>([]);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function toggleCat(id: string) {
    setSelectedCatIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/organizations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          organizationType,
          countryCode,
          location,
          geographicCoverage,
          contactInformation,
          website,
          categoryIds: selectedCatIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create organization.");
        return;
      }
      setName("");
      setLocation("");
      setGeographicCoverage("");
      setContactInformation("");
      setWebsite("");
      setSelectedCatIds([]);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this organization from the directory?")) return;
    await fetch(`/api/admin/organizations/${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-neutral-950">
          Organization Directory
        </h1>
        <p className="text-sm text-neutral-600">
          Manage government departments, municipalities, NGOs, research
          institutions, and community organizations eligible to receive
          administrator-approved LAUE reports.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-900">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add Organization</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Input
                required
                placeholder="Organization name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <Select
                value={organizationType}
                onChange={(e) => setOrganizationType(e.target.value)}
              >
                {ORGANIZATION_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
              <Select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </Select>

              <Input
                placeholder="Primary city / headquarters location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
              <Input
                placeholder="Geographic coverage (e.g., Maharashtra State)"
                value={geographicCoverage}
                onChange={(e) => setGeographicCoverage(e.target.value)}
              />
              <Input
                required
                placeholder="Contact email or official desk"
                value={contactInformation}
                onChange={(e) => setContactInformation(e.target.value)}
              />
              <Input
                type="url"
                placeholder="https://official-website.org (optional)"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-medium text-neutral-700">
                Relevant Categories
              </div>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCat(cat.id)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-colors ${
                      selectedCatIds.includes(cat.id)
                        ? "border-blue-600 bg-blue-50 text-blue-800"
                        : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            <Button type="submit" disabled={saving}>
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Add Organization
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {organizations.length === 0 ? (
          <Card className="md:col-span-2 border-dashed">
            <CardContent className="p-10 text-center text-sm text-neutral-500">
              No organizations registered yet. Add relevant civic institutions
              above.
            </CardContent>
          </Card>
        ) : (
          organizations.map((org) => (
            <Card key={org.id}>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-blue-600" />
                      <h3 className="font-display text-base font-semibold text-neutral-950">
                        {org.name}
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                      <Badge variant="outline">
                        {ORGANIZATION_TYPES.find(
                          (t) => t.value === org.organization_type
                        )?.label || org.organization_type}
                      </Badge>
                      <span className="inline-flex items-center gap-1">
                        <CountryFlag code={org.country_code} className="h-3 w-4" />
                        {org.country_name}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(org.id)}
                    aria-label="Delete organization"
                    className="rounded p-1.5 text-neutral-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="text-xs text-neutral-600 space-y-1">
                  {org.geographic_coverage && (
                    <div>
                      <strong>Coverage:</strong> {org.geographic_coverage}
                    </div>
                  )}
                  {org.location && (
                    <div>
                      <strong>Location:</strong> {org.location}
                    </div>
                  )}
                  <div>
                    <strong>Contact:</strong> {org.contact_information}
                  </div>
                  {isSafeHttpUrl(org.website) && (
                    <div>
                      <a
                        href={org.website!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                      >
                        {org.website}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                </div>

                {org.categories.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {org.categories.map((cat) => (
                      <Badge key={cat.id} variant="blue">
                        {cat.name}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
