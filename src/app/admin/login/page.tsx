import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { getVerifiedAdminSession } from "@/lib/auth/admin";
import { isSupabaseConfigured } from "@/lib/env";

async function AdminLoginGate() {
  const existingSession = await getVerifiedAdminSession();
  if (existingSession) {
    redirect("/admin/dashboard");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50/70 px-4 py-12">
      <AdminLoginForm supabaseConfigured={isSupabaseConfigured()} />
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-neutral-50/70">
          <div className="h-80 w-full max-w-md rounded-xl bg-white border border-neutral-200 animate-pulse" />
        </div>
      }
    >
      <AdminLoginGate />
    </Suspense>
  );
}
