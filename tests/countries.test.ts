import { describe, expect, it } from "vitest";
import {
  COUNTRIES,
  GLOBAL_COUNTRY_CODE,
  GLOBAL_COUNTRY_LABEL,
  filterCountries,
  getCountryByCode,
  getCountryDisplayName,
  isValidIsoCountryCode,
  normalizeCountrySelection,
} from "@/lib/countries";

describe("International Country System (ISO 3166-1 alpha-2)", () => {
  it("loads recognized ISO countries and excludes fake LAUE country records", () => {
    expect(COUNTRIES.length).toBeGreaterThan(230);
    expect(COUNTRIES.every((c) => /^[A-Z]{2}$/.test(c.code))).toBe(true);
    expect(COUNTRIES.some((c) => c.code === "IN" && c.name === "India")).toBe(true);
    expect(COUNTRIES.some((c) => c.code === "US")).toBe(true);
    expect(COUNTRIES.some((c) => c.code === "ALL")).toBe(false);
    expect(COUNTRIES.some((c) => c.name.includes("LAUE"))).toBe(false);
  });

  it("treats LAUE — All Countries (ALL) strictly as a global query scope, never a country", () => {
    expect(isValidIsoCountryCode(GLOBAL_COUNTRY_CODE)).toBe(false);
    expect(isValidIsoCountryCode("LAUE")).toBe(false);
    expect(isValidIsoCountryCode("IN")).toBe(true);
    expect(isValidIsoCountryCode("in")).toBe(true);
  });

  it("normalizes selections safely and defaults unknown codes to ALL", () => {
    expect(normalizeCountrySelection(undefined)).toBe(GLOBAL_COUNTRY_CODE);
    expect(normalizeCountrySelection("in")).toBe("IN");
    expect(normalizeCountrySelection("LAUE")).toBe(GLOBAL_COUNTRY_CODE);
    expect(normalizeCountrySelection("INVALID_CODE")).toBe(GLOBAL_COUNTRY_CODE);
    expect(getCountryDisplayName("ALL")).toBe(GLOBAL_COUNTRY_LABEL);
    expect(getCountryDisplayName("IN")).toBe("India");
  });

  it("supports searching countries by name, ISO code, and region", () => {
    expect(filterCountries("India").some((c) => c.code === "IN")).toBe(true);
    expect(filterCountries("AE").some((c) => c.code === "AE")).toBe(true);
    expect(getCountryByCode("GB")?.name).toBe("United Kingdom");
  });
});
