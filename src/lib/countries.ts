import worldCountries from "world-countries";

export const GLOBAL_COUNTRY_CODE = "ALL" as const;
export const GLOBAL_COUNTRY_LABEL = "LAUE — All Countries" as const;
export const COUNTRY_COOKIE_NAME = "laue_country" as const;

export interface CountryMeta {
  code: string; // ISO 3166-1 alpha-2 uppercase (e.g., "IN", "US")
  name: string;
  officialName: string;
  flag: string;
  region: string;
  subregion: string;
}

export type CountrySelection = typeof GLOBAL_COUNTRY_CODE | string;

const EXCLUDED_NON_CIVIC_CODES = new Set(["AQ"]);

export const COUNTRIES: CountryMeta[] = worldCountries
  .filter(
    (c) =>
      /^[A-Z]{2}$/.test(c.cca2) &&
      !EXCLUDED_NON_CIVIC_CODES.has(c.cca2) &&
      Boolean(c.name?.common)
  )
  .map((c) => ({
    code: c.cca2.toUpperCase(),
    name: c.name.common,
    officialName: c.name.official || c.name.common,
    flag: c.flag || "",
    region: c.region || "International",
    subregion: c.subregion || "",
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

export const COUNTRY_BY_CODE: Record<string, CountryMeta> = Object.fromEntries(
  COUNTRIES.map((c) => [c.code, c])
);

export const FEATURED_COUNTRY_CODES = [
  "IN",
  "US",
  "GB",
  "CA",
  "AU",
  "DE",
  "FR",
  "JP",
  "BR",
  "ZA",
  "AE",
] as const;

export function isValidIsoCountryCode(
  code?: string | null
): code is string {
  if (!code) return false;
  const upper = code.trim().toUpperCase();
  if (upper === GLOBAL_COUNTRY_CODE || upper === "LAUE") return false;
  return Boolean(COUNTRY_BY_CODE[upper]);
}

export function normalizeCountrySelection(
  input?: string | null
): CountrySelection {
  if (!input) return GLOBAL_COUNTRY_CODE;
  const trimmed = input.trim().toUpperCase();
  if (
    trimmed === "" ||
    trimmed === GLOBAL_COUNTRY_CODE ||
    trimmed === "LAUE" ||
    trimmed === "GLOBAL"
  ) {
    return GLOBAL_COUNTRY_CODE;
  }
  return COUNTRY_BY_CODE[trimmed] ? trimmed : GLOBAL_COUNTRY_CODE;
}

export function getCountryByCode(code?: string | null): CountryMeta | null {
  if (!isValidIsoCountryCode(code)) return null;
  return COUNTRY_BY_CODE[code.trim().toUpperCase()] ?? null;
}

export function getCountryDisplayName(selection?: string | null): string {
  const normalized = normalizeCountrySelection(selection);
  if (normalized === GLOBAL_COUNTRY_CODE) return GLOBAL_COUNTRY_LABEL;
  return COUNTRY_BY_CODE[normalized]?.name ?? GLOBAL_COUNTRY_LABEL;
}

export function filterCountries(query: string): CountryMeta[] {
  const q = query.trim().toLowerCase();
  if (!q) return COUNTRIES;
  return COUNTRIES.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.code.toLowerCase() === q ||
      c.officialName.toLowerCase().includes(q) ||
      c.region.toLowerCase().includes(q)
  );
}
