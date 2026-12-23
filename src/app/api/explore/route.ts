import { NextResponse } from "next/server";
import { getExploreData } from "@/lib/data/public-queries";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const page = Number(searchParams.get("page") || "1");
  const pageSize = Number(searchParams.get("pageSize") || "12");

  const payload = await getExploreData({
    countrySelection: searchParams.get("country"),
    search: searchParams.get("search"),
    categorySlug: searchParams.get("category"),
    state: searchParams.get("state"),
    district: searchParams.get("district"),
    city: searchParams.get("city"),
    page: Number.isFinite(page) ? page : 1,
    pageSize: Number.isFinite(pageSize) ? pageSize : 12,
  });

  return NextResponse.json(payload);
}
