import { NextResponse } from "next/server";
import { requireAdminApi, writeAuditLog } from "@/lib/auth/admin";
import { processSubmissionAI } from "@/lib/ai/process-submission";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const result = await processSubmissionAI(id, { preserveManualCategory: false });

  await writeAuditLog({
    adminUserId: auth.session.adminUser.id,
    action: "submission.retry_ai",
    entityType: "submission",
    entityId: id,
    metadata: { aiStatus: result.aiStatus, error: result.error || null },
  });

  return NextResponse.json(result, {
    status: result.processed ? 200 : 422,
  });
}
