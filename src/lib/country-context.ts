import { cookies } from "next/headers";
import {
  COUNTRY_COOKIE_NAME,
  GLOBAL_COUNTRY_CODE,
  normalizeCountrySelection,
  type CountrySelection,
} from "@/lib/countries";

export async function resolveServerCountrySelection(
  searchParamCountry?: string | string[] | null
): Promise<CountrySelection> {
  const paramVal = Array.isArray(searchParamCountry)
    ? searchParamCountry[0]
    : searchParamCountry;

  if (paramVal && paramVal.trim() !== "") {
    return normalizeCountrySelection(paramVal);
  }

  try {
    const cookieStore = await cookies();
    const cookieVal = cookieStore.get(COUNTRY_COOKIE_NAME)?.value;
    return normalizeCountrySelection(cookieVal);
  } catch {
    return GLOBAL_COUNTRY_CODE;
  }
}
