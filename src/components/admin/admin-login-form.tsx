"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, Lock, Mail } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function AdminLoginForm({
  supabaseConfigured,
}: {
  supabaseConfigured: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next")?.startsWith("/admin")
    ? searchParams.get("next")!
    : "/admin/dashboard";

  const [mode, setMode] = React.useState<"password" | "magic_link" | "reset">(
    "password"
  );
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [infoMessage, setInfoMessage] = React.useState<string | null>(null);

  async function verifyAdminAllowlistOrSignOut() {
    const res = await fetch("/api/admin/me", { cache: "no-store" });
    if (res.ok) {
      router.push(nextPath);
      router.refresh();
      return;
    }
    const supabase = createBrowserSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    const data = await res.json().catch(() => ({}));
    setError(
      data.error ||
        "Access denied. Your email address is not on the authorized LAUE administrator allowlist."
    );
  }

  async function handlePasswordSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError(
        "Supabase environment variables are not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
      );
      return;
    }

    setLoading(true);
    try {
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (signInErr) {
        setError(signInErr.message);
        return;
      }

      await verifyAdminAllowlistOrSignOut();
    } finally {
      setLoading(false);
    }
  }

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError("Supabase is not configured.");
      return;
    }

    setLoading(true);
    try {
      const redirectTo = `${window.location.origin}/admin/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { error: otpErr } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: {
          shouldCreateUser: false,
          emailRedirectTo: redirectTo,
        },
      });
      if (otpErr) {
        setError(otpErr.message);
        return;
      }
      setInfoMessage(
        "If this email is registered as an authorized administrator, a one-time sign-in link has been sent."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordReset(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError("Supabase is not configured.");
      return;
    }

    setLoading(true);
    try {
      const redirectTo = `${window.location.origin}/admin/auth/callback?next=/admin/settings`;
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        { redirectTo }
      );
      if (resetErr) {
        setError(resetErr.message);
        return;
      }
      setInfoMessage(
        "If an authorized account matches this email, password reset instructions have been dispatched."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md space-y-6">
      <div className="space-y-2 text-center">
        <div className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-950 text-white font-display text-base font-bold">
          L
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-neutral-950">
          Welcome back.
        </h1>
        <p className="text-sm text-neutral-600">
          Sign in to your private LAUE workspace.
        </p>
      </div>

      <Card className="border-neutral-200 shadow-sm">
        <CardContent className="p-6 sm:p-8 space-y-5">
          {!supabaseConfigured && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div>
                Supabase credentials are not configured yet. Configure{" "}
                <code className="font-mono">.env.local</code> and run{" "}
                <code className="font-mono">npm run setup:admin</code> to
                provision your initial SUPER_ADMIN.
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {infoMessage && (
            <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{infoMessage}</span>
            </div>
          )}

          {mode === "password" && (
            <form onSubmit={handlePasswordSignIn} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Administrator Email
                </label>
                <Input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@laue-workspace.org"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="admin-password"
                    className="block text-xs font-medium text-neutral-700"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("reset");
                      setError(null);
                      setInfoMessage(null);
                    }}
                    className="text-xs font-medium text-blue-600 hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <Input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                />
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Verifying access...
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" />
                    Sign in
                  </>
                )}
              </Button>
            </form>
          )}

          {mode === "magic_link" && (
            <form onSubmit={handleMagicLink} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="otp-email"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Authorized Email
                </label>
                <Input
                  id="otp-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@laue-workspace.org"
                />
              </div>
              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Mail className="h-4 w-4" />
                )}
                Send Magic Sign-In Link
              </Button>
            </form>
          )}

          {mode === "reset" && (
            <form onSubmit={handlePasswordReset} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="reset-email"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Administrator Email
                </label>
                <Input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@laue-workspace.org"
                />
              </div>
              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Send Reset Link
              </Button>
            </form>
          )}

          <div className="flex items-center justify-between border-t border-neutral-100 pt-4 text-xs">
            {mode === "password" ? (
              <button
                type="button"
                onClick={() => {
                  setMode("magic_link");
                  setError(null);
                  setInfoMessage(null);
                }}
                className="font-medium text-neutral-600 hover:text-neutral-950 cursor-pointer"
              >
                Use email magic link instead
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMode("password");
                  setError(null);
                  setInfoMessage(null);
                }}
                className="font-medium text-neutral-600 hover:text-neutral-950 cursor-pointer"
              >
                Back to password sign-in
              </button>
            )}
            <span className="text-neutral-400">Allowlist protected</span>
          </div>
        </CardContent>
      </Card>

      <div className="text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-neutral-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Return to public LAUE platform
        </Link>
      </div>
    </div>
  );
}
