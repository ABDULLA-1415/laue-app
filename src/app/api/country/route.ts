import { NextResponse } from "next/server";
import {
  COUNTRY_COOKIE_NAME,
  getCountryDisplayName,
  normalizeCountrySelection,
} from "@/lib/countries";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { countryCode?: string };
    const selection = normalizeCountrySelection(body.countryCode);

    const response = NextResponse.json({
      countrySelection: selection,
      countryLabel: getCountryDisplayName(selection),
    });

    response.cookies.set(COUNTRY_COOKIE_NAME, selection, {
      path: "/",
      maxAge: 60 * 60 * 24 * 180,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Invalid country selection payload." },
      { status: 400 }
    );
  }
}
