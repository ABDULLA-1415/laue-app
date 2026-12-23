"use client";

import * as React from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { COUNTRIES } from "@/lib/countries";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";

export function ContactForm({ defaultCountry }: { defaultCountry?: string }) {
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [subject, setSubject] = React.useState("");
  const [countryCode, setCountryCode] = React.useState(
    defaultCountry && defaultCountry !== "ALL" ? defaultCountry : ""
  );
  const [message, setMessage] = React.useState("");
  const [websiteConfirm, setWebsiteConfirm] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [sent, setSent] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          subject,
          countryCode: countryCode || undefined,
          message,
          websiteConfirm,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send message.");
        return;
      }
      setSent(true);
    } catch {
      setError("Network error while sending message.");
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <Card>
        <CardContent className="p-8 space-y-4">
          <CheckCircle2 className="h-8 w-8 text-emerald-600" />
          <h2 className="font-display text-xl font-bold text-neutral-950">
            Message received
          </h2>
          <p className="text-sm text-neutral-600">
            Thank you for contacting LAUE. Your inquiry has been recorded for
            our team.
          </p>
          <Button type="button" variant="outline" onClick={() => setSent(false)}>
            Send another message
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-6 sm:p-8">
        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={websiteConfirm}
            onChange={(e) => setWebsiteConfirm(e.target.value)}
            className="hidden"
            aria-hidden="true"
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-neutral-700">
                Your name
              </label>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-neutral-700">
                Email address
              </label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@organization.org"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-neutral-700">
                Subject
              </label>
              <Input
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Institutional partnership, privacy request, etc."
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-neutral-700">
                Country (optional)
              </label>
              <Select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
              >
                <option value="">Global / Not specified</option>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-neutral-700">
              Message
            </label>
            <Textarea
              required
              minLength={10}
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can we collaborate or assist?"
            />
          </div>

          <Button type="submit" disabled={submitting} size="lg">
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              "Send Message"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
