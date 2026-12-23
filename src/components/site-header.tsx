"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { CountrySelector } from "@/components/country-selector";
import { GLOBAL_COUNTRY_CODE } from "@/lib/countries";
import { cn } from "@/lib/utils";

export function SiteHeader({
  activeCountry = GLOBAL_COUNTRY_CODE,
}: {
  activeCountry?: string;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const countryQuery =
    activeCountry && activeCountry !== GLOBAL_COUNTRY_CODE
      ? `?country=${encodeURIComponent(activeCountry)}`
      : "";

  const navItems = [
    { href: `/how-it-works${countryQuery}`, base: "/how-it-works", label: "How It Works" },
    { href: `/explore${countryQuery}`, base: "/explore", label: "Explore Issues" },
    { href: `/mission${countryQuery}`, base: "/mission", label: "Our Mission" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Brand + Global Country Selector */}
        <div className="flex items-center gap-3 sm:gap-5 min-w-0">
          <Link
            href={countryQuery ? `/${countryQuery}` : "/"}
            className="flex items-center gap-2.5 shrink-0 group"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-950 text-white font-display text-sm font-bold tracking-tight transition-transform group-hover:scale-[1.03]">
              L
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-neutral-950">
              LAUE
            </span>
          </Link>

          <div className="hidden md:block">
            <React.Suspense
              fallback={
                <div className="h-9 w-48 rounded-full border border-neutral-200 bg-neutral-50 animate-pulse" />
              }
            >
              <CountrySelector initialCountry={activeCountry} />
            </React.Suspense>
          </div>
        </div>

        {/* Desktop Nav */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7"
        >
          {navItems.map((item) => {
            const active = pathname === item.base;
            return (
              <Link
                key={item.base}
                href={item.href}
                className={cn(
                  "text-sm font-medium transition-colors",
                  active
                    ? "text-blue-600"
                    : "text-neutral-600 hover:text-neutral-950"
                )}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href={`/submit${countryQuery}`}
            className="inline-flex h-9 items-center justify-center rounded-lg bg-neutral-950 px-4 text-sm font-semibold text-white transition-colors hover:bg-neutral-800"
          >
            Share a Problem
          </Link>
        </nav>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <div className="md:hidden">
            <React.Suspense
              fallback={
                <div className="h-9 w-32 rounded-full border border-neutral-200 bg-neutral-50" />
              }
            >
              <CountrySelector initialCountry={activeCountry} compact />
            </React.Suspense>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            aria-label="Toggle navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 text-neutral-800 hover:bg-neutral-50"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-neutral-200 bg-white px-4 py-4 lg:hidden animate-fade-up">
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => (
              <Link
                key={item.base}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "rounded-lg px-3 py-2.5 text-sm font-medium",
                  pathname === item.base
                    ? "bg-blue-50 text-blue-700"
                    : "text-neutral-800 hover:bg-neutral-50"
                )}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href={`/countries${
                activeCountry && activeCountry !== GLOBAL_COUNTRY_CODE
                  ? `/${activeCountry}`
                  : ""
              }`}
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
            >
              Country Overview
            </Link>
            <Link
              href={`/submit${countryQuery}`}
              onClick={() => setMobileOpen(false)}
              className="mt-2 inline-flex h-10 items-center justify-center rounded-lg bg-neutral-950 px-4 text-sm font-semibold text-white"
            >
              Share a Problem
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
