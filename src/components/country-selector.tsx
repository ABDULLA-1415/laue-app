"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronDown, Globe2, Search, X } from "lucide-react";
import {
  COUNTRY_COOKIE_NAME,
  FEATURED_COUNTRY_CODES,
  GLOBAL_COUNTRY_CODE,
  GLOBAL_COUNTRY_LABEL,
  filterCountries,
  getCountryByCode,
  normalizeCountrySelection,
} from "@/lib/countries";
import { CountryFlag } from "@/components/country-flag";
import { cn } from "@/lib/utils";

interface CountrySelectorProps {
  initialCountry?: string;
  compact?: boolean;
  onSelectCountry?: (code: string) => void;
  className?: string;
}

export function CountrySelector({
  initialCountry = GLOBAL_COUNTRY_CODE,
  compact = false,
  onSelectCountry,
  className,
}: CountrySelectorProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [optimisticCountry, setOptimisticCountry] = React.useState<string | null>(
    null
  );
  const [isUpdating, setIsUpdating] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  const urlCountry = searchParams.get("country");
  const selected =
    optimisticCountry ??
    normalizeCountrySelection(urlCountry || initialCountry);

  // Close on outside click or Escape
  React.useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    if (open) {
      document.addEventListener("mousedown", handleOutside);
      document.addEventListener("keydown", handleKey);
      setTimeout(() => searchInputRef.current?.focus(), 30);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const filteredCountries = React.useMemo(
    () => filterCountries(query),
    [query]
  );

  const featuredList = React.useMemo(
    () =>
      FEATURED_COUNTRY_CODES.map((code) => getCountryByCode(code)).filter(
        Boolean
      ),
    []
  );

  const activeMeta =
    selected === GLOBAL_COUNTRY_CODE ? null : getCountryByCode(selected);

  async function handleSelect(nextCodeRaw: string) {
    const nextCode = normalizeCountrySelection(nextCodeRaw);
    setOptimisticCountry(nextCode);
    setOpen(false);
    setQuery("");

    if (onSelectCountry) {
      onSelectCountry(nextCode);
      return;
    }

    setIsUpdating(true);
    try {
      try {
        localStorage.setItem(COUNTRY_COOKIE_NAME, nextCode);
      } catch {
        // Ignore storage restrictions
      }
      await fetch("/api/country", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ countryCode: nextCode }),
      });

      // Handle route-specific URL sync cleanly
      if (pathname.startsWith("/countries")) {
        if (nextCode === GLOBAL_COUNTRY_CODE) {
          router.push("/countries");
        } else {
          router.push(`/countries/${nextCode}`);
        }
      } else {
        const params = new URLSearchParams(searchParams.toString());
        if (nextCode === GLOBAL_COUNTRY_CODE) {
          params.delete("country");
        } else {
          params.set("country", nextCode);
        }
        // Reset location sub-filters when switching country
        params.delete("state");
        params.delete("district");
        params.delete("city");
        params.delete("page");
        const qs = params.toString();
        router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      }
      router.refresh();
    } finally {
      setIsUpdating(false);
      setOptimisticCountry(null);
    }
  }

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Select country or global view"
        data-testid="country-selector-trigger"
        className={cn(
          "inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white text-left text-sm font-medium text-neutral-900 shadow-2xs transition-all hover:border-neutral-300 hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer",
          compact ? "h-9 px-3 max-w-[200px]" : "h-9 px-3.5 max-w-[260px]",
          open && "border-blue-600 ring-2 ring-blue-600/15"
        )}
      >
        <CountryFlag code={selected} />
        <span className="truncate">
          {selected === GLOBAL_COUNTRY_CODE
            ? GLOBAL_COUNTRY_LABEL
            : activeMeta?.name || selected}
        </span>
        {selected !== GLOBAL_COUNTRY_CODE && (
          <span className="hidden sm:inline-block rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-neutral-600">
            {selected}
          </span>
        )}
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 text-neutral-500 shrink-0 transition-transform duration-150",
            open && "rotate-180",
            isUpdating && "animate-pulse text-blue-600"
          )}
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Country selector"
          className="fixed inset-x-4 top-16 z-50 sm:absolute sm:inset-x-auto sm:left-0 sm:top-full sm:mt-2 sm:w-[360px] rounded-xl border border-neutral-200 bg-white shadow-xl overflow-hidden animate-fade-up"
        >
          {/* Search Header */}
          <div className="border-b border-neutral-100 p-3">
            <div className="relative flex items-center">
              <Search className="absolute left-3 h-4 w-4 text-neutral-400 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search country or ISO code (e.g. India, IN)..."
                aria-label="Search countries"
                className="h-9 w-full rounded-lg border border-neutral-200 bg-neutral-50/70 pl-9 pr-8 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 text-neutral-400 hover:text-neutral-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-[360px] overflow-y-auto p-1.5">
            {/* Special Worldwide Aggregated Option */}
            {(!query.trim() ||
              "laue all countries global worldwide"
                .toLowerCase()
                .includes(query.trim().toLowerCase())) && (
              <button
                type="button"
                onClick={() => handleSelect(GLOBAL_COUNTRY_CODE)}
                data-testid="country-option-ALL"
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer",
                  selected === GLOBAL_COUNTRY_CODE
                    ? "bg-blue-50/80 text-blue-950"
                    : "hover:bg-neutral-50 text-neutral-900"
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-blue-600 text-white shrink-0">
                    <Globe2 className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">
                      {GLOBAL_COUNTRY_LABEL}
                    </div>
                    <div className="text-[11px] text-neutral-500">
                      Worldwide aggregated view across all countries
                    </div>
                  </div>
                </div>
                {selected === GLOBAL_COUNTRY_CODE && (
                  <Check className="h-4 w-4 text-blue-600 shrink-0" />
                )}
              </button>
            )}

            {/* Quick Countries when not searching */}
            {!query.trim() && (
              <div className="px-2 pt-2 pb-1">
                <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                  Quick Select
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {featuredList.map(
                    (c) =>
                      c && (
                        <button
                          key={`quick-${c.code}`}
                          type="button"
                          onClick={() => handleSelect(c.code)}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium transition-colors cursor-pointer",
                            selected === c.code
                              ? "border-blue-600 bg-blue-50 text-blue-900"
                              : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
                          )}
                        >
                          <CountryFlag code={c.code} className="h-3.5 w-4" />
                          <span>{c.name}</span>
                        </button>
                      )
                  )}
                </div>
              </div>
            )}

            <div className="px-2 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
              All Countries ({filteredCountries.length})
            </div>

            {filteredCountries.length === 0 ? (
              <div className="px-3 py-6 text-center text-sm text-neutral-500">
                No matching countries found.
              </div>
            ) : (
              filteredCountries.map((country) => {
                const isSelected = selected === country.code;
                return (
                  <button
                    key={country.code}
                    type="button"
                    onClick={() => handleSelect(country.code)}
                    data-testid={`country-option-${country.code}`}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors cursor-pointer",
                      isSelected
                        ? "bg-blue-50/70 font-semibold text-blue-950"
                        : "text-neutral-800 hover:bg-neutral-50"
                    )}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <CountryFlag code={country.code} />
                      <span className="truncate">{country.name}</span>
                    </span>
                    <span className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-[11px] text-neutral-400">
                        {country.code}
                      </span>
                      {isSelected && (
                        <Check className="h-4 w-4 text-blue-600" />
                      )}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
