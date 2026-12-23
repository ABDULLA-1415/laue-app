"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Save, ShieldAlert } from "lucide-react";
import type { AdminRole, PlatformSettings } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface SettingsManagerProps {
  initialSettings: PlatformSettings;
  adminRole: AdminRole;
  integrationStatus: {
    supabasePublic: boolean;
    supabaseServiceRole: boolean;
    openAI: boolean;
    openAIChatModel: string;
    openAIEmbeddingModel: string;
    submissionSaltConfigured: boolean;
  };
}

export function SettingsManager({
  initialSettings,
  adminRole,
  integrationStatus,
}: SettingsManagerProps) {
  const router = useRouter();
  const isSuperAdmin = adminRole === "SUPER_ADMIN";

  const [minGroupSize, setMinGroupSize] = React.useState(
    initialSettings.privacy_min_group_size
  );
  const [rateLimit, setRateLimit] = React.useState(
    initialSettings.rate_limit_max_submissions_per_hour
  );
  const [aiAutoProcess, setAiAutoProcess] = React.useState(
    initialSettings.ai_auto_process
  );
  const [aiThreshold, setAiThreshold] = React.useState(
    initialSettings.ai_similarity_threshold
  );
  const [saving, setSaving] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          privacy_min_group_size: Number(minGroupSize),
          rate_limit_max_submissions_per_hour: Number(rateLimit),
          ai_auto_process: Boolean(aiAutoProcess),
          ai_similarity_threshold: Number(aiThreshold),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update platform settings.");
        return;
      }
      setMessage("Platform settings saved.");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-neutral-950">
          Platform Settings &amp; Diagnostics
        </h1>
        <p className="text-sm text-neutral-600">
          Configure privacy aggregation thresholds, anti-spam rate limits, and
          AI clustering sensitivity.
        </p>
      </div>

      {message && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-900">
          {error}
        </div>
      )}

      {/* Integration Health */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Environment &amp; Integration Status</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          {[
            {
              label: "Supabase Public API",
              ok: integrationStatus.supabasePublic,
            },
            {
              label: "Supabase Service Role",
              ok: integrationStatus.supabaseServiceRole,
            },
            {
              label: `OpenAI (${integrationStatus.openAIChatModel})`,
              ok: integrationStatus.openAI,
            },
            {
              label: "Custom Submission IP Salt",
              ok: integrationStatus.submissionSaltConfigured,
            },
          ].map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between rounded-lg border border-neutral-200 px-3 py-2.5"
            >
              <span className="font-medium text-neutral-800">{item.label}</span>
              <Badge variant={item.ok ? "success" : "warning"}>
                {item.ok ? "Configured" : "Action Needed"}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Tunable Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Governance &amp; AI Parameters</CardTitle>
        </CardHeader>
        <CardContent>
          {!isSuperAdmin && (
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <ShieldAlert className="h-4 w-4 text-amber-700" />
              Read-only mode. Only SUPER_ADMIN accounts can modify platform settings.
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-neutral-700">
                  Minimum Public Group Size (Privacy Safeguard)
                </label>
                <Input
                  type="number"
                  min={1}
                  max={25}
                  disabled={!isSuperAdmin}
                  value={minGroupSize}
                  onChange={(e) => setMinGroupSize(Number(e.target.value))}
                />
                <p className="text-[11px] text-neutral-500">
                  Public recurring groups &amp; locality summaries require at least this many matching reports.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-neutral-700">
                  Max Submissions Per Fingerprint / Hour
                </label>
                <Input
                  type="number"
                  min={1}
                  max={100}
                  disabled={!isSuperAdmin}
                  value={rateLimit}
                  onChange={(e) => setRateLimit(Number(e.target.value))}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-neutral-700">
                  AI Semantic Similarity Threshold (0.50 – 0.98)
                </label>
                <Input
                  type="number"
                  step="0.01"
                  min={0.5}
                  max={0.98}
                  disabled={!isSuperAdmin}
                  value={aiThreshold}
                  onChange={(e) => setAiThreshold(Number(e.target.value))}
                />
              </div>

              <div className="flex items-center gap-3 pt-6">
                <input
                  id="ai-auto-process"
                  type="checkbox"
                  disabled={!isSuperAdmin}
                  checked={aiAutoProcess}
                  onChange={(e) => setAiAutoProcess(e.target.checked)}
                  className="h-4 w-4 rounded border-neutral-300 text-blue-600"
                />
                <label
                  htmlFor="ai-auto-process"
                  className="text-xs font-medium text-neutral-800"
                >
                  Automatically run AI categorization &amp; embedding on new submissions
                </label>
              </div>
            </div>

            {isSuperAdmin && (
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Settings
              </Button>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
