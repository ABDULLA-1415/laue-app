"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Layers, Loader2, MapPin, RefreshCw, Sparkles } from "lucide-react";
import type { ProblemGroupRecord } from "@/lib/types";
import { CountryFlag } from "@/components/country-flag";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AiInsightsClientProps {
  groups: ProblemGroupRecord[];
  pendingOrFailed: {
    id: string;
    title: string;
    country_code: string;
    country_name: string;
    ai_status: string;
    ai_error: string | null;
  }[];
  crossCountryComparison: {
    country_code: string;
    country_name: string;
    total: number;
    topCategory: string;
  }[];
  locationHotspots: { location: string; count: number }[];
}

export function AiInsightsClient({
  groups,
  pendingOrFailed,
  crossCountryComparison,
  locationHotspots,
}: AiInsightsClientProps) {
  const router = useRouter();
  const [retrying, setRetrying] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);

  async function retryAllFailed() {
    setRetrying(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/ai/retry-batch", { method: "POST" });
      const data = await res.json();
      setMessage(
        `Attempted ${data.attempted || 0}: ${data.completed || 0} completed, ${
          data.failed || 0
        } failed.${data.lastError ? ` (${data.lastError})` : ""}`
      );
      router.refresh();
    } finally {
      setRetrying(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-neutral-950">
            AI Insights &amp; Pattern Clustering
          </h1>
          <p className="text-sm text-neutral-600">
            Semantic pgvector clusters, location hotspots, cross-country
            category patterns, and failed-job recovery.
          </p>
        </div>

        <Button
          type="button"
          onClick={retryAllFailed}
          disabled={retrying || pendingOrFailed.length === 0}
        >
          {retrying ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          Retry Pending/Failed AI ({pendingOrFailed.length})
        </Button>
      </div>

      {message && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs text-blue-900">
          {message}
        </div>
      )}

      {/* Cross-Country Comparison & Location Hotspots */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Cross-Country Issue Patterns
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {crossCountryComparison.length === 0 ? (
              <p className="text-sm text-neutral-500">
                No cross-country comparison data yet.
              </p>
            ) : (
              crossCountryComparison.map((row) => (
                <div
                  key={row.country_code}
                  className="flex items-center justify-between rounded-lg border border-neutral-100 px-3 py-2 text-xs"
                >
                  <span className="flex items-center gap-2 font-medium text-neutral-900">
                    <CountryFlag code={row.country_code} className="h-3.5 w-4" />
                    {row.country_name}
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">Top: {row.topCategory}</Badge>
                    <span className="font-mono font-semibold text-neutral-700">
                      {row.total}
                    </span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Location-Based Hotspots
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {locationHotspots.length === 0 ? (
              <p className="text-sm text-neutral-500">
                No localized hotspots detected yet.
              </p>
            ) : (
              locationHotspots.map((h) => (
                <div
                  key={h.location}
                  className="flex items-center justify-between rounded-lg border border-neutral-100 px-3 py-2 text-xs"
                >
                  <span className="inline-flex items-center gap-1.5 font-medium text-neutral-800 truncate">
                    <MapPin className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                    {h.location}
                  </span>
                  <Badge variant="blue">{h.count} report(s)</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Similar Problem Groups */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-blue-600" />
            AI-Identified Problem Groups ({groups.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {groups.length === 0 ? (
            <p className="text-sm text-neutral-500">
              No problem groups created yet. Groups appear automatically as
              submissions are processed with OpenAI embeddings.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {groups.map((grp) => (
                <div
                  key={grp.id}
                  className="rounded-xl border border-neutral-200 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <Badge variant="blue">
                      <Layers className="h-3 w-3" />
                      {grp.submission_count} linked
                    </Badge>
                    <span className="inline-flex items-center gap-1.5 text-xs text-neutral-500">
                      <CountryFlag code={grp.country_code} className="h-3 w-4" />
                      {grp.country_name}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-neutral-950">
                    {grp.title}
                  </h3>
                  <p className="text-xs text-neutral-600">{grp.group_summary}</p>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-neutral-400">
                    <span>Scope: {grp.geographic_scope}</span>
                    {grp.category_name && <span>• {grp.category_name}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Failed / Pending AI Queue */}
      {pendingOrFailed.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Pending / Failed AI Processing Queue
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {pendingOrFailed.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-1 rounded-lg border border-amber-200 bg-amber-50/50 p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <span className="font-semibold text-neutral-950">
                    {item.title}
                  </span>{" "}
                  <span className="text-neutral-500">({item.country_code})</span>
                  {item.ai_error && (
                    <div className="text-red-700 mt-0.5">{item.ai_error}</div>
                  )}
                </div>
                <Badge variant="warning">{item.ai_status}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
