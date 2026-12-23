import { NextResponse } from "next/server";
import { isServiceRoleConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { contactMessageSchema } from "@/lib/validation";
import {
  checkAndRecordRateLimit,
  extractClientIp,
  hashFingerprint,
} from "@/lib/security";
import { isValidIsoCountryCode } from "@/lib/countries";

export async function POST(request: Request) {
  if (!isServiceRoleConfigured()) {
    return NextResponse.json(
      { error: "Database service is not configured yet." },
      { status: 503 }
    );
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = contactMessageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid contact form input." },
        { status: 400 }
      );
    }

    if (parsed.data.websiteConfirm) {
      return NextResponse.json({ error: "Rejected." }, { status: 400 });
    }

    const fingerprint = hashFingerprint(
      extractClientIp(request),
      request.headers.get("user-agent") || ""
    );
    const rate = await checkAndRecordRateLimit(`contact:${fingerprint}`, 5, 60);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many messages sent. Please wait before trying again." },
        { status: 429 }
      );
    }

    const countryCode = isValidIsoCountryCode(parsed.data.countryCode)
      ? parsed.data.countryCode.toUpperCase()
      : null;

    const { error } = await admin.from("contact_messages").insert({
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase(),
      subject: parsed.data.subject,
      message: parsed.data.message,
      country_code: countryCode,
    });

    if (error) {
      return NextResponse.json(
        { error: "Failed to record your message." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
