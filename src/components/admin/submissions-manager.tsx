"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Eye,
  Flag,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { COUNTRIES, GLOBAL_COUNTRY_CODE, GLOBAL_COUNTRY_LABEL } from "@/lib/countries";
import type { AdminRole, AdminSubmissionRecord, CategoryRecord } from "@/lib/types";
import { CountryFlag } from "@/components/country-flag";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import { formatDateTime } from "@/lib/utils";

interface SubmissionsManagerProps {
  initialItems: AdminSubmissionRecord[];
  total: number;
  categories: CategoryRecord[];
  adminRole: AdminRole;
  initialFilters: {
    country: string;
    categoryId: string;
    status: string;
    aiStatus: string;
    search: string;
    dateFrom: string;
    dateTo: string;
  };
}

export function SubmissionsManager({
  initialItems,
  total,
  categories,
  adminRole,
  initialFilters,
}: SubmissionsManagerProps) {
  const router = useRouter();
  const items = initialItems;
  const [selected, setSelected] = React.useState<AdminSubmissionRecord | null>(
    null
  );
  const [editCategory, setEditCategory] = React.useState("");
  const [editSummary, setEditSummary] = React.useState("");
  const [editStatus, setEditStatus] = React.useState("pending");
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const [country, setCountry] = React.useState(initialFilters.country);
  const [categoryId, setCategoryId] = React.useState(initialFilters.categoryId);
  const [status, setStatus] = React.useState(initialFilters.status);
  const [aiStatus, setAiStatus] = React.useState(initialFilters.aiStatus);
  const [search, setSearch] = React.useState(initialFilters.search);
  const [dateFrom, setDateFrom] = React.useState(initialFilters.dateFrom);
  const [dateTo, setDateTo] = React.useState(initialFilters.dateTo);

  function openDetail(sub: AdminSubmissionRecord) {
    setSelected(sub);
    setEditCategory(sub.category_id || "");
    setEditSummary(sub.ai_summary || "");
    setEditStatus(sub.status);
    setFeedback(null);
  }

  function applyQuery(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (country && country !== GLOBAL_COUNTRY_CODE) params.set("country", country);
    if (categoryId) params.set("categoryId", categoryId);
    if (status) params.set("status", status);
    if (aiStatus) params.set("aiStatus", aiStatus);
    if (search.trim()) params.set("search", search.trim());
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);
    const qs = params.toString();
    router.push(qs ? `/admin/submissions?${qs}` : "/admin/submissions");
  }

  async function saveChanges(subId: string, overrides?: Partial<{ status: string; categoryId: string | null; aiSummary: string | null }>) {
    setBusyId(subId);
    setFeedback(null);
    try {
      const payload = {
        status: overrides?.status ?? editStatus,
        categoryId:
          overrides?.categoryId !== undefined
            ? overrides.categoryId
            : editCategory || null,
        aiSummary:
          overrides?.aiSummary !== undefined
            ? overrides.aiSummary
            : editSummary.trim() || null,
      };
      const res = await fetch(`/api/admin/submissions/${subId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error || "Update failed.");
        return;
      }
      setFeedback("Submission updated.");
      setSelected(null);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function retryAi(subId: string) {
    setBusyId(subId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/submissions/${subId}/retry-ai`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error || "AI processing retry failed.");
      } else {
        setFeedback("AI processing completed.");
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function deleteSubmission(subId: string) {
    if (!confirm("Permanently delete this submission?")) return;
    setBusyId(subId);
    try {
      const res = await fetch(`/api/admin/submissions/${subId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setSelected(null);
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-neutral-950">
            Submission Management
          </h1>
          <p className="text-sm text-neutral-600">
            {total} total matching submissions. Review AI summaries, correct
            categories, or flag inappropriate reports.
          </p>
        </div>
      </div>

      {feedback && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-medium text-blue-900">
          {feedback}
        </div>
      )}

      {/* Filter Bar */}
      <Card>
        <CardContent className="p-4">
          <form
            onSubmit={applyQuery}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-neutral-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Keywords, city, title..."
                className="pl-9"
              />
            </div>

            <Select value={country} onChange={(e) => setCountry(e.target.value)}>
              <option value={GLOBAL_COUNTRY_CODE}>{GLOBAL_COUNTRY_LABEL}</option>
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
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>

            <Select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All Moderation Statuses</option>
              <option value="pending">Pending</option>
              <option value="reviewed">Reviewed</option>
              <option value="flagged">Flagged</option>
              <option value="archived">Archived</option>
            </Select>

            <Select value={aiStatus} onChange={(e) => setAiStatus(e.target.value)}>
              <option value="">All AI Statuses</option>
              <option value="completed">AI Completed</option>
              <option value="pending">AI Pending</option>
              <option value="failed">AI Failed</option>
            </Select>

            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="From date"
            />
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="To date"
            />
            <Button type="submit">Filter Submissions</Button>
          </form>
        </CardContent>
      </Card>

      {/* Submissions Table */}
      <Card>
        <CardContent className="p-0">
          {items.length === 0 ? (
            <div className="p-10 text-center text-sm text-neutral-500">
              No submissions matched your filter criteria.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50/70 text-xs text-neutral-500">
                    <th className="px-4 py-3 font-medium">Submission</th>
                    <th className="px-4 py-3 font-medium">Country &amp; Locality</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium">AI Status</th>
                    <th className="px-4 py-3 font-medium">Moderation</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {items.map((sub) => (
                    <tr key={sub.id} className="hover:bg-neutral-50/60">
                      <td className="px-4 py-3.5 max-w-sm">
                        <div className="font-medium text-neutral-950 truncate">
                          {sub.title}
                        </div>
                        <div className="mt-0.5 text-xs text-neutral-500 truncate">
                          {sub.ai_summary || sub.description}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-neutral-700">
                        <div className="flex items-center gap-1.5 font-medium">
                          <CountryFlag code={sub.country_code} className="h-3.5 w-4" />
                          {sub.country_name}
                        </div>
                        <div className="mt-0.5 text-neutral-400">
                          {[sub.city, sub.district_or_region, sub.state_or_province]
                            .filter(Boolean)
                            .join(", ") || "Country level"}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <Badge variant="outline">{sub.category_name}</Badge>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <Badge
                          variant={
                            sub.ai_status === "completed"
                              ? "success"
                              : sub.ai_status === "failed"
                                ? "danger"
                                : "warning"
                          }
                        >
                          {sub.ai_status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <Badge
                          variant={
                            sub.status === "reviewed"
                              ? "blue"
                              : sub.status === "flagged"
                                ? "danger"
                                : "outline"
                          }
                        >
                          {sub.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => openDetail(sub)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Inspect
                          </Button>
                          {sub.ai_status !== "completed" && (
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              disabled={busyId === sub.id}
                              onClick={() => retryAi(sub.id)}
                            >
                              {busyId === sub.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <RefreshCw className="h-3.5 w-3.5" />
                              )}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Inspection Modal */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-neutral-500">
                  <CountryFlag code={selected.country_code} className="h-3.5 w-4" />
                  <span>
                    {[
                      selected.city,
                      selected.district_or_region,
                      selected.state_or_province,
                      selected.country_name,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                  <span>•</span>
                  <span>{formatDateTime(selected.created_at)}</span>
                </div>
                <h2 className="mt-2 font-display text-xl font-bold text-neutral-950">
                  {selected.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 text-sm leading-relaxed text-neutral-800 whitespace-pre-wrap">
              {selected.description}
            </div>

            {selected.image_url && (
              <div className="overflow-hidden rounded-xl border border-neutral-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selected.image_url}
                  alt={selected.title}
                  className="max-h-64 w-full object-cover"
                />
              </div>
            )}

            <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 font-semibold text-blue-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Diagnostics
                </span>
                <span>
                  Status: <strong>{selected.ai_status}</strong>
                  {selected.ai_confidence !== null
                    ? ` • Confidence ${(selected.ai_confidence * 100).toFixed(0)}%`
                    : ""}
                </span>
              </div>
              {selected.ai_error && (
                <p className="text-red-700">Error: {selected.ai_error}</p>
              )}
              {selected.ai_keywords.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {selected.ai_keywords.map((k) => (
                    <span
                      key={k}
                      className="rounded bg-white px-2 py-0.5 border border-blue-200 text-blue-900"
                    >
                      {k}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-neutral-700">
                  Assigned Category
                </label>
                <Select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                >
                  <option value="">Uncategorized</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-neutral-700">
                  Moderation Status
                </label>
                <Select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                >
                  <option value="pending">Pending</option>
                  <option value="reviewed">Reviewed</option>
                  <option value="flagged">Flagged (Hidden from public)</option>
                  <option value="archived">Archived</option>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-neutral-700">
                Neutral AI / Editorial Summary
              </label>
              <Textarea
                rows={3}
                value={editSummary}
                onChange={(e) => setEditSummary(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-4">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busyId === selected.id}
                  onClick={() => retryAi(selected.id)}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry AI
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busyId === selected.id}
                  onClick={() => saveChanges(selected.id, { status: "flagged" })}
                >
                  <Flag className="h-3.5 w-3.5 text-amber-600" />
                  Flag
                </Button>
                {adminRole === "SUPER_ADMIN" && (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={busyId === selected.id}
                    onClick={() => deleteSubmission(selected.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                )}
              </div>

              <Button
                type="button"
                disabled={busyId === selected.id}
                onClick={() => saveChanges(selected.id)}
              >
                {busyId === selected.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                Save Review Changes
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
