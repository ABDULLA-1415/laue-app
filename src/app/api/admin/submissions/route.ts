import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { getAdminSubmissions } from "@/lib/data/admin-queries";

export async function GET(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const data = await getAdminSubmissions({
    country: searchParams.get("country") || undefined,
    categoryId: searchParams.get("categoryId") || undefined,
    status: searchParams.get("status") || undefined,
    aiStatus: searchParams.get("aiStatus") || undefined,
    search: searchParams.get("search") || undefined,
    dateFrom: searchParams.get("dateFrom") || undefined,
    dateTo: searchParams.get("dateTo") || undefined,
    page: Number(searchParams.get("page") || "1"),
    pageSize: Number(searchParams.get("pageSize") || "20"),
  });

  return NextResponse.json(data);
}
