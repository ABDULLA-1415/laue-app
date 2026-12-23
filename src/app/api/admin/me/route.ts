import { NextResponse } from "next/server";
import { getVerifiedAdminSession } from "@/lib/auth/admin";

export async function GET() {
  const session = await getVerifiedAdminSession();
  if (!session) {
    return NextResponse.json(
      {
        authorized: false,
        error: "Your account is not on the authorized LAUE administrator allowlist.",
      },
      { status: 403 }
    );
  }

  return NextResponse.json({
    authorized: true,
    admin: {
      id: session.adminUser.id,
      email: session.adminUser.email,
      fullName: session.adminUser.full_name,
      role: session.adminUser.role,
    },
  });
}
