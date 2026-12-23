import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ContactForm } from "@/components/contact-form";
import { resolveServerCountrySelection } from "@/lib/country-context";

async function ContactContent() {
  const activeCountry = await resolveServerCountrySelection();

  return (
    <div className="flex min-h-screen flex-col bg-neutral-50/40">
      <SiteHeader activeCountry={activeCountry} />
      <main className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 space-y-8">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">
              Contact
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-neutral-950 sm:text-4xl">
              Connect with the LAUE team.
            </h1>
            <p className="text-base text-neutral-600">
              Reach out for institutional partnerships, NGO or municipal data
              briefings, media inquiries, or privacy questions. To report a
              community issue, please use the dedicated problem submission form.
            </p>
          </div>

          <ContactForm defaultCountry={activeCountry} />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export default function ContactPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-sm text-neutral-500">Loading...</div>}>
      <ContactContent />
    </Suspense>
  );
}
