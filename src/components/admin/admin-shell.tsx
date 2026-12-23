"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Building2,
  FileSpreadsheet,
  FolderKanban,
  Globe2,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Shield,
  Sparkles,
  X,
} from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import type { AdminRole } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface AdminShellProps {
  adminEmail: string;
  adminRole: AdminRole;
  adminName?: string | null;
  children: React.ReactNode;
}

export function AdminShell({
  adminEmail,
  adminRole,
  adminName,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  const navItems = [
    { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/submissions", label: "Submissions", icon: Inbox },
    { href: "/admin/countries", label: "Countries", icon: Globe2 },
    { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    { href: "/admin/ai-insights", label: "AI Insights", icon: Sparkles },
    { href: "/admin/reports", label: "Reports", icon: FileSpreadsheet },
    { href: "/admin/organizations", label: "Organizations", icon: Building2 },
    { href: "/admin/categories", label: "Categories", icon: FolderKanban },
    ...(adminRole === "SUPER_ADMIN"
      ? [{ href: "/admin/admin-users", label: "Admin Users", icon: Shield }]
      : []),
    { href: "/admin/settings", label: "Settings", icon: Settings },
  ];

  async function handleSignOut() {
    const supabase = createBrowserSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen bg-neutral-50/60">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-neutral-200 lg:bg-white">
        <div className="flex h-16 items-center justify-between border-b border-neutral-100 px-5">
          <Link href="/admin/dashboard" className="flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-neutral-950 text-white font-display text-xs font-bold">
              L
            </span>
            <span className="font-display text-base font-bold tracking-tight text-neutral-950">
              LAUE
            </span>
            <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-600">
              Admin
            </span>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-neutral-950 text-white"
                    : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-neutral-100 p-4 space-y-3">
          <div className="space-y-1">
            <div className="truncate text-xs font-semibold text-neutral-950">
              {adminName || adminEmail}
            </div>
            <div className="truncate text-[11px] text-neutral-500">
              {adminEmail}
            </div>
            <Badge variant={adminRole === "SUPER_ADMIN" ? "blue" : "outline"}>
              {adminRole}
            </Badge>
          </div>
          <div className="flex items-center justify-between pt-1">
            <Link
              href="/"
              className="text-xs font-medium text-neutral-500 hover:text-neutral-950"
            >
              Public site ↗
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 hover:text-red-700 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Mobile Bar */}
        <header className="flex h-14 items-center justify-between border-b border-neutral-200 bg-white px-4 lg:hidden">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-neutral-950 text-white font-display text-xs font-bold">
              L
            </span>
            <span className="font-display text-sm font-bold text-neutral-950">
              LAUE Workspace
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen((p) => !p)}
            aria-label="Toggle admin menu"
            className="rounded-lg border border-neutral-200 p-1.5"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>

        {sidebarOpen && (
          <div className="border-b border-neutral-200 bg-white p-3 lg:hidden space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium",
                    pathname === item.href
                      ? "bg-neutral-950 text-white"
                      : "text-neutral-700 hover:bg-neutral-100"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={handleSignOut}
              className="mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
