import { NextResponse } from "next/server";
import { requireAdminApi, writeAuditLog } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { processSubmissionAI } from "@/lib/ai/process-submission";

export async function POST() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data: queue } = await admin
    .from("submissions")
    .select("id")
    .in("ai_status", ["pending", "failed"])
    .order("created_at", { ascending: true })
    .limit(15);

  const items = queue || [];
  let completed = 0;
  let failed = 0;
  let lastError: string | undefined;

  for (const row of items) {
    const res = await processSubmissionAI(row.id);
    if (res.processed) completed += 1;
    else {
      failed += 1;
      lastError = res.error;
    }
  }

  await writeAuditLog({
    adminUserId: auth.session.adminUser.id,
    action: "ai.retry_batch",
    entityType: "submission",
    metadata: { totalAttempted: items.length, completed, failed },
  });

  return NextResponse.json({
    attempted: items.length,
    completed,
    failed,
    lastError: lastError ?? null,
  });
}
