import { NextResponse } from "next/server";
import { requireAdminApi, writeAuditLog } from "@/lib/auth/admin";
import { getPlatformSettings } from "@/lib/data/admin-queries";
import { getSystemIntegrationStatus } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { platformSettingsSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const [settings, integrationStatus] = await Promise.all([
    getPlatformSettings(),
    Promise.resolve(getSystemIntegrationStatus()),
  ]);

  return NextResponse.json({ settings, integrationStatus });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi("SUPER_ADMIN");
  if (!auth.ok) return auth.response;

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  try {
    const body = await request.json();
    const parsed = platformSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid settings payload." },
        { status: 400 }
      );
    }

    const entries = Object.entries(parsed.data).map(([key, value]) => ({
      key,
      value,
      updated_by: auth.session.adminUser.id,
    }));

    const { error } = await admin
      .from("platform_settings")
      .upsert(entries, { onConflict: "key" });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await writeAuditLog({
      adminUserId: auth.session.adminUser.id,
      action: "settings.update",
      entityType: "platform_settings",
      metadata: parsed.data,
    });

    return NextResponse.json({ settings: parsed.data });
  } catch {
    return NextResponse.json({ error: "Invalid request JSON." }, { status: 400 });
  }
}
