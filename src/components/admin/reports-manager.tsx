"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  Plus,
} from "lucide-react";
import { COUNTRIES, GLOBAL_COUNTRY_CODE, GLOBAL_COUNTRY_LABEL } from "@/lib/countries";
import type {
  CategoryRecord,
  OrganizationRecord,
  ReportRecord,
} from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { formatDateShort } from "@/lib/utils";

interface ReportsManagerProps {
  reports: ReportRecord[];
  organizations: OrganizationRecord[];
  categories: CategoryRecord[];
}

export function ReportsManager({
  reports,
  organizations,
  categories,
}: ReportsManagerProps) {
  const router = useRouter();
  const [title, setTitle] = React.useState("");
  const [countryCode, setCountryCode] = React.useState<string>(GLOBAL_COUNTRY_CODE);
  const [stateOrProvince, setStateOrProvince] = React.useState("");
  const [districtOrRegion, setDistrictOrRegion] = React.useState("");
  const [city, setCity] = React.useState("");
  const [categoryId, setCategoryId] = React.useState("");
  const [periodStart, setPeriodStart] = React.useState("");
  const [periodEnd, setPeriodEnd] = React.useState("");
  const [reportingPeriod, setReportingPeriod] = React.useState("");
  const [generating, setGenerating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [assocOrgByReport, setAssocOrgByReport] = React.useState<Record<string, string>>({});
  const [busyReportId, setBusyReportId] = React.useState<string | null>(null);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setGenerating(true);
    try {
      const res = await fetch("/api/admin/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || undefined,
          countryCode,
          stateOrProvince: stateOrProvince.trim() || undefined,
          districtOrRegion: districtOrRegion.trim() || undefined,
          city: city.trim() || undefined,
          categoryId: categoryId || undefined,
          periodStart: periodStart || undefined,
          periodEnd: periodEnd || undefined,
          reportingPeriod: reportingPeriod.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not generate report.");
        return;
      }
      setTitle("");
      router.refresh();
    } finally {
      setGenerating(false);
    }
  }

  async function updateReportStatus(reportId: string, status: string) {
    setBusyReportId(reportId);
    setError(null);
    try {
      const res = await fetch(`/api/admin/reports/${reportId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d.error || "Failed to update report status.");
        return;
      }
      router.refresh();
    } finally {
      setBusyReportId(null);
    }
  }

  async function associateOrganization(reportId: string) {
    const organizationId = assocOrgByReport[reportId];
    if (!organizationId) return;
    setBusyReportId(reportId);
    setError(null);
    try {
      const res = await fetch("/api/admin/report-organizations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId, organizationId }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d.error || "Failed to associate organization.");
        return;
      }
      router.refresh();
    } finally {
      setBusyReportId(null);
    }
  }

  async function advanceOutreachStatus(outreachId: string, status: string) {
    setError(null);
    const res = await fetch("/api/admin/report-organizations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: outreachId, status }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Outreach status transition rejected.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-neutral-950">
          Report Generation &amp; Distribution
        </h1>
        <p className="text-sm text-neutral-600">
          Compile analytical briefs for {GLOBAL_COUNTRY_LABEL} or granular
          countries, states, districts, cities, and categories. Export PDF/CSV
          and require administrator review before sharing.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900">
          {error}
        </div>
      )}

      {/* Generator Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Generate Analytical Report</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleGenerate} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Input
                placeholder="Custom report title (optional)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <Select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
              >
                <option value={GLOBAL_COUNTRY_CODE}>
                  {GLOBAL_COUNTRY_LABEL}
                </option>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </Select>
              <Select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </Select>

              <Input
                placeholder="State / Province (optional)"
                value={stateOrProvince}
                onChange={(e) => setStateOrProvince(e.target.value)}
              />
              <Input
                placeholder="District / Region (optional)"
                value={districtOrRegion}
                onChange={(e) => setDistrictOrRegion(e.target.value)}
              />
              <Input
                placeholder="City / Town (optional)"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />

              <Input
                type="date"
                value={periodStart}
                onChange={(e) => setPeriodStart(e.target.value)}
                aria-label="Start date"
              />
              <Input
                type="date"
                value={periodEnd}
                onChange={(e) => setPeriodEnd(e.target.value)}
                aria-label="End date"
              />
              <Input
                placeholder="Period label (e.g., Q4 2026)"
                value={reportingPeriod}
                onChange={(e) => setReportingPeriod(e.target.value)}
              />
            </div>

            <Button type="submit" disabled={generating}>
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating Report...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Generate Report
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Saved Reports List */}
      <div className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-neutral-950">
          Generated Reports ({reports.length})
        </h2>

        {reports.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-10 text-center text-sm text-neutral-500">
              No reports generated yet. Use the builder above to compile your
              first civic brief.
            </CardContent>
          </Card>
        ) : (
          reports.map((report) => (
            <Card key={report.id}>
              <CardContent className="p-6 space-y-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="blue">{report.country_name}</Badge>
                      <Badge variant="outline">
                        {report.total_submissions} submission(s)
                      </Badge>
                      <Badge
                        variant={
                          report.status === "approved"
                            ? "success"
                            : report.status === "reviewed"
                              ? "blue"
                              : "warning"
                        }
                      >
                        {report.status}
                      </Badge>
                      {report.ai_narrative_generated && (
                        <Badge variant="outline">AI Executive Narrative</Badge>
                      )}
                    </div>
                    <h3 className="font-display text-lg font-bold text-neutral-950">
                      {report.title}
                    </h3>
                    <p className="text-xs text-neutral-500">
                      Period: {report.reporting_period} • Scope:{" "}
                      {report.location || report.country_name} • Created{" "}
                      {formatDateShort(report.created_at)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={`/api/admin/reports/${report.id}/pdf`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-semibold text-neutral-950 hover:bg-neutral-50"
                    >
                      <FileText className="h-3.5 w-3.5 text-red-600" />
                      Download PDF
                    </a>
                    <a
                      href={`/api/admin/reports/${report.id}/csv`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-semibold text-neutral-950 hover:bg-neutral-50"
                    >
                      <Download className="h-3.5 w-3.5 text-emerald-600" />
                      Download CSV
                    </a>
                  </div>
                </div>

                <div className="rounded-lg border border-neutral-100 bg-neutral-50/70 p-4 space-y-2 text-xs leading-relaxed text-neutral-700">
                  <div>
                    <strong className="text-neutral-950">
                      Executive Summary:{" "}
                    </strong>
                    {report.summary}
                  </div>
                  {report.observations && (
                    <div>
                      <strong className="text-neutral-950">
                        Observations:{" "}
                      </strong>
                      {report.observations}
                    </div>
                  )}
                  <div className="text-neutral-500">
                    <strong>Data Limitations: </strong>
                    {report.limitations}
                  </div>
                </div>

                {/* Human Approval Gate */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-4">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-neutral-500">Review Status:</span>
                    {(["drafted", "reviewed", "approved"] as const).map((st) => (
                      <Button
                        key={st}
                        type="button"
                        size="sm"
                        variant={report.status === st ? "default" : "outline"}
                        disabled={busyReportId === report.id}
                        onClick={() => updateReportStatus(report.id, st)}
                      >
                        {st === "approved" && (
                          <CheckCircle2 className="h-3 w-3" />
                        )}
                        {st}
                      </Button>
                    ))}
                  </div>

                  {/* Associate Organization */}
                  <div className="flex items-center gap-2">
                    <Select
                      value={assocOrgByReport[report.id] || ""}
                      onChange={(e) =>
                        setAssocOrgByReport((prev) => ({
                          ...prev,
                          [report.id]: e.target.value,
                        }))
                      }
                      className="h-9 text-xs w-56"
                    >
                      <option value="">Attach organization...</option>
                      {organizations.map((org) => (
                        <option key={org.id} value={org.id}>
                          {org.name} ({org.country_code})
                        </option>
                      ))}
                    </Select>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={!assocOrgByReport[report.id] || busyReportId === report.id}
                      onClick={() => associateOrganization(report.id)}
                    >
                      <Building2 className="h-3.5 w-3.5" />
                      Link
                    </Button>
                  </div>
                </div>

                {/* Linked Organizations Outreach Tracking */}
                {report.outreach && report.outreach.length > 0 && (
                  <div className="space-y-2 border-t border-neutral-100 pt-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700">
                      <FileSpreadsheet className="h-3.5 w-3.5 text-blue-600" />
                      Organization Sharing &amp; Approval Workflow (Manual Approval Required)
                    </div>
                    <div className="space-y-2">
                      {report.outreach.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-col gap-2 rounded-lg border border-neutral-200 px-3 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div>
                            <span className="font-semibold text-neutral-950">
                              {item.organization_name}
                            </span>{" "}
                            <Badge variant="outline" className="ml-1">
                              {item.status}
                            </Badge>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {(
                              [
                                "drafted",
                                "reviewed",
                                "approved",
                                "sent",
                                "acknowledged",
                              ] as const
                            ).map((nextSt) => (
                              <button
                                key={nextSt}
                                type="button"
                                onClick={() =>
                                  advanceOutreachStatus(item.id, nextSt)
                                }
                                className={`rounded border px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                                  item.status === nextSt
                                    ? "border-blue-600 bg-blue-50 text-blue-800"
                                    : "border-neutral-200 text-neutral-600 hover:bg-neutral-50"
                                }`}
                              >
                                {nextSt}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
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
