import { NextResponse } from "next/server";
import { City, State } from "country-state-city";
import { isValidIsoCountryCode } from "@/lib/countries";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const country = searchParams.get("country")?.trim().toUpperCase() || "";
  const stateNameOrCode = searchParams.get("state")?.trim() || "";

  if (!isValidIsoCountryCode(country)) {
    return NextResponse.json({
      states: [],
      cities: [],
      reportedStates: [],
      reportedDistricts: [],
      reportedCities: [],
    });
  }

  const rawStates = State.getStatesOfCountry(country) || [];
  const states = rawStates
    .map((s) => ({
      name: s.name,
      isoCode: s.isoCode,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  let cities: { name: string }[] = [];
  if (stateNameOrCode) {
    const matchedState = rawStates.find(
      (s) =>
        s.isoCode.toLowerCase() === stateNameOrCode.toLowerCase() ||
        s.name.toLowerCase() === stateNameOrCode.toLowerCase()
    );
    if (matchedState) {
      cities = (City.getCitiesOfState(country, matchedState.isoCode) || [])
        .map((c) => ({ name: c.name }))
        .sort((a, b) => a.name.localeCompare(b.name));
    }
  } else {
    // Limit country-wide city autocomplete list when no state selected
    cities = (City.getCitiesOfCountry(country) || [])
      .slice(0, 200)
      .map((c) => ({ name: c.name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  const reportedStates = new Set<string>();
  const reportedDistricts = new Set<string>();
  const reportedCities = new Set<string>();

  const admin = createAdminClient();
  if (admin) {
    const { data: rows } = await admin
      .from("submissions")
      .select("state_or_province, district_or_region, city")
      .eq("country_code", country)
      .in("status", ["pending", "reviewed"])
      .limit(1000);

    for (const row of rows || []) {
      if (row.state_or_province?.trim()) reportedStates.add(row.state_or_province.trim());
      if (row.district_or_region?.trim())
        reportedDistricts.add(row.district_or_region.trim());
      if (row.city?.trim()) reportedCities.add(row.city.trim());
    }
  }

  return NextResponse.json({
    states,
    cities,
    reportedStates: Array.from(reportedStates).sort(),
    reportedDistricts: Array.from(reportedDistricts).sort(),
    reportedCities: Array.from(reportedCities).sort(),
  });
}
