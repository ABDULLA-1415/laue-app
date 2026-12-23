"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  FileImage,
  Loader2,
  Lock,
  Sparkles,
  X,
} from "lucide-react";
import {
  COUNTRIES,
  isValidIsoCountryCode,
} from "@/lib/countries";
import { MISSION_DISCLAIMER } from "@/lib/constants";
import type { CategoryRecord } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import { CountryFlag } from "@/components/country-flag";

interface SubmitProblemFormProps {
  initialCountry: string;
  categories: CategoryRecord[];
  supabaseConfigured: boolean;
}

interface LocationOptionResponse {
  states: { name: string; isoCode: string }[];
  cities: { name: string }[];
}

export function SubmitProblemForm({
  initialCountry,
  categories,
  supabaseConfigured,
}: SubmitProblemFormProps) {
  const defaultIso = isValidIsoCountryCode(initialCountry)
    ? initialCountry
    : "";

  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [manualCountryCode, setManualCountryCode] = React.useState<string | null>(
    null
  );
  const countryCode = manualCountryCode ?? defaultIso;
  const setCountryCode = (code: string) => setManualCountryCode(code);
  const [stateOrProvince, setStateOrProvince] = React.useState("");
  const [districtOrRegion, setDistrictOrRegion] = React.useState("");
  const [city, setCity] = React.useState("");
  const [categoryId, setCategoryId] = React.useState("");
  const [anonymous, setAnonymous] = React.useState(true);
  const [publicAttributionName, setPublicAttributionName] = React.useState("");
  const [consentGiven, setConsentGiven] = React.useState(false);
  const [websiteConfirm, setWebsiteConfirm] = React.useState("");
  const [imageFile, setImageFile] = React.useState<File | null>(null);
  const [imagePreview, setImagePreview] = React.useState<string | null>(null);

  const [locationData, setLocationData] = React.useState<{
    country: string;
    states: { name: string; isoCode: string }[];
    cities: { name: string }[];
  }>({ country: "", states: [], cities: [] });
  const [loadingLocations, setLoadingLocations] = React.useState(false);

  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [successResult, setSuccessResult] = React.useState<{
    submissionId: string;
    countryCode: string;
    countryName: string;
    aiStatus: string;
    aiCategorySlug: string | null;
    aiMessage: string;
  } | null>(null);

  const statesList =
    isValidIsoCountryCode(countryCode) && locationData.country === countryCode
      ? locationData.states
      : [];
  const citiesList =
    isValidIsoCountryCode(countryCode) && locationData.country === countryCode
      ? locationData.cities
      : [];

  // Fetch states and cities whenever countryCode or state changes
  React.useEffect(() => {
    if (!isValidIsoCountryCode(countryCode)) {
      return;
    }
    let cancelled = false;
    const params = new URLSearchParams({ country: countryCode });
    if (stateOrProvince.trim()) params.set("state", stateOrProvince.trim());

    Promise.resolve().then(() => {
      if (!cancelled) setLoadingLocations(true);
    });

    fetch(`/api/locations?${params.toString()}`)
      .then((res) => res.json())
      .then((data: LocationOptionResponse) => {
        if (cancelled) return;
        setLocationData({
          country: countryCode,
          states: data.states || [],
          cities: data.cities || [],
        });
      })
      .catch(() => {
        // Silent fallback to manual text inputs
      })
      .finally(() => {
        if (!cancelled) setLoadingLocations(false);
      });

    return () => {
      cancelled = true;
    };
  }, [countryCode, stateOrProvince]);

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setErrorMsg("Only JPEG, PNG, or WebP images are supported.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("Image file size must be 5 MB or less.");
      return;
    }
    setErrorMsg(null);
    setImageFile(file);
    const url = URL.createObjectURL(file);
    setImagePreview(url);
  }

  function clearImage() {
    setImageFile(null);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!isValidIsoCountryCode(countryCode)) {
      setErrorMsg("Please select the country where this problem is occurring.");
      return;
    }
    if (!consentGiven) {
      setErrorMsg(
        "Please confirm consent to include your submission in aggregated civic insights."
      );
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("description", description.trim());
      formData.append("countryCode", countryCode);
      formData.append("stateOrProvince", stateOrProvince.trim());
      formData.append("districtOrRegion", districtOrRegion.trim());
      formData.append("city", city.trim());
      // Only send UUID categoryId if real DB categories are loaded
      const isUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          categoryId
        );
      if (isUuid) {
        formData.append("categoryId", categoryId);
      }
      formData.append("anonymous", anonymous ? "true" : "false");
      formData.append(
        "publicAttributionName",
        anonymous ? "" : publicAttributionName.trim()
      );
      formData.append("consentGiven", consentGiven ? "true" : "false");
      formData.append("websiteConfirm", websiteConfirm);
      if (imageFile) {
        formData.append("image", imageFile);
      }

      const res = await fetch("/api/submissions", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || "Unable to submit report. Please review fields.");
        return;
      }

      setSuccessResult(data);
      setTitle("");
      setDescription("");
      setDistrictOrRegion("");
      setCity("");
      setCategoryId("");
      setPublicAttributionName("");
      clearImage();
    } catch {
      setErrorMsg("Network error while submitting your report. Please retry.");
    } finally {
      setSubmitting(false);
    }
  }

  if (successResult) {
    return (
      <Card className="border-neutral-200 bg-white">
        <CardContent className="p-8 sm:p-10 space-y-6">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-neutral-950">
              Thank you. Your voice has been recorded.
            </h2>
            <p className="text-sm leading-relaxed text-neutral-600">
              {successResult.aiMessage}
            </p>
          </div>

          <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 p-4 text-xs text-neutral-600 space-y-1.5">
            <div className="flex justify-between gap-4">
              <span className="text-neutral-500">Reference ID</span>
              <span className="font-mono font-medium text-neutral-950">
                {successResult.submissionId}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-neutral-500">Country Scope</span>
              <span className="flex items-center gap-1.5 font-medium text-neutral-950">
                <CountryFlag code={successResult.countryCode} className="h-3.5 w-4" />
                {successResult.countryName} ({successResult.countryCode})
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-neutral-500">AI Processing Status</span>
              <span className="font-medium text-neutral-950 capitalize">
                {successResult.aiStatus}
                {successResult.aiCategorySlug
                  ? ` (${successResult.aiCategorySlug})`
                  : ""}
              </span>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-neutral-500">
            {MISSION_DISCLAIMER}
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Button
              type="button"
              onClick={() => setSuccessResult(null)}
              variant="default"
            >
              Submit another problem
            </Button>
            <Button asChild variant="outline">
              <Link href={`/explore?country=${successResult.countryCode}`}>
                Explore {successResult.countryName} issues
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-neutral-200 bg-white">
      <CardContent className="p-6 sm:p-10">
        {!supabaseConfigured && (
          <div className="mb-6 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <strong className="font-semibold">Database setup needed:</strong>{" "}
              Supabase credentials are not configured in `.env.local` yet. You
              can preview the form fields below, and submissions will store
              directly in PostgreSQL once Supabase environment variables are set.
            </div>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50/80 p-4 text-sm text-red-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Honeypot field hidden from human visitors */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="websiteConfirm">Leave empty</label>
            <input
              id="websiteConfirm"
              name="websiteConfirm"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={websiteConfirm}
              onChange={(e) => setWebsiteConfirm(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="problem-title"
              className="block text-sm font-medium text-neutral-950"
            >
              Problem title <span className="text-red-500">*</span>
            </label>
            <Input
              id="problem-title"
              name="title"
              required
              minLength={6}
              maxLength={180}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Persistent drinking water shortage in Ward 14 for three weeks"
            />
            <p className="text-xs text-neutral-500">
              A concise, factual summary of the issue affecting your community.
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="problem-description"
              className="block text-sm font-medium text-neutral-950"
            >
              Detailed description <span className="text-red-500">*</span>
            </label>
            <Textarea
              id="problem-description"
              name="description"
              required
              minLength={20}
              maxLength={5000}
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what is happening, how often it occurs, who is affected, and how it impacts daily life..."
            />
            <div className="flex justify-between text-xs text-neutral-400">
              <span>Avoid including private phone numbers or sensitive IDs.</span>
              <span>{description.length}/5000</span>
            </div>
          </div>

          {/* Location Grid */}
          <div className="rounded-xl border border-neutral-200 bg-neutral-50/50 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-neutral-950">
                Geographic Context
              </h3>
              {loadingLocations && (
                <span className="inline-flex items-center gap-1.5 text-xs text-neutral-500">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Loading regions...
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="country-code"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Country <span className="text-red-500">*</span>
                </label>
                <Select
                  id="country-code"
                  name="countryCode"
                  required
                  value={countryCode}
                  onChange={(e) => {
                    setCountryCode(e.target.value);
                    setStateOrProvince("");
                    setCity("");
                  }}
                >
                  <option value="">Select a country...</option>
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="state-province"
                  className="block text-xs font-medium text-neutral-700"
                >
                  State or province
                </label>
                <Input
                  id="state-province"
                  name="stateOrProvince"
                  list="state-suggestions"
                  value={stateOrProvince}
                  onChange={(e) => setStateOrProvince(e.target.value)}
                  placeholder="Select or type state / province"
                />
                <datalist id="state-suggestions">
                  {statesList.map((s) => (
                    <option key={s.isoCode} value={s.name} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="district-region"
                  className="block text-xs font-medium text-neutral-700"
                >
                  District or region
                </label>
                <Input
                  id="district-region"
                  name="districtOrRegion"
                  value={districtOrRegion}
                  onChange={(e) => setDistrictOrRegion(e.target.value)}
                  placeholder="e.g., Pune District, Cook County"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="city-town"
                  className="block text-xs font-medium text-neutral-700"
                >
                  City or town
                </label>
                <Input
                  id="city-town"
                  name="city"
                  list="city-suggestions"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Select or type city / town"
                />
                <datalist id="city-suggestions">
                  {citiesList.slice(0, 300).map((c) => (
                    <option key={c.name} value={c.name} />
                  ))}
                </datalist>
              </div>
            </div>
          </div>

          {/* Optional Category & Image */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <label
                htmlFor="category-select"
                className="flex items-center gap-1.5 text-sm font-medium text-neutral-950"
              >
                Category <span className="text-xs font-normal text-neutral-400">(Optional)</span>
              </label>
              <Select
                id="category-select"
                name="categoryId"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                <option value="">Let AI categorize automatically</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </Select>
              <p className="inline-flex items-center gap-1 text-xs text-neutral-500">
                <Sparkles className="h-3 w-3 text-blue-600" />
                AI verifies category &amp; detects similar reports.
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-neutral-950">
                Photo attachment{" "}
                <span className="text-xs font-normal text-neutral-400">
                  (Optional, max 5MB)
                </span>
              </label>
              {!imagePreview ? (
                <label className="flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-neutral-300 bg-white px-3 text-sm text-neutral-600 transition-colors hover:border-blue-500 hover:text-neutral-950">
                  <FileImage className="h-4 w-4 text-neutral-400" />
                  <span>Attach JPEG, PNG, or WebP</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageSelect}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="flex items-center justify-between rounded-lg border border-neutral-200 bg-neutral-50 p-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imagePreview}
                      alt="Selected upload preview"
                      className="h-9 w-9 rounded object-cover border border-neutral-200"
                    />
                    <span className="truncate text-xs text-neutral-700">
                      {imageFile?.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={clearImage}
                    aria-label="Remove image"
                    className="rounded p-1 text-neutral-400 hover:bg-neutral-200 hover:text-neutral-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Privacy & Attribution */}
          <div className="rounded-xl border border-neutral-200 p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-neutral-950">
              <Lock className="h-4 w-4 text-blue-600" />
              Privacy &amp; Attribution Preference
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setAnonymous(true)}
                className={`rounded-lg border p-3.5 text-left transition-all cursor-pointer ${
                  anonymous
                    ? "border-blue-600 bg-blue-50/50 ring-1 ring-blue-600"
                    : "border-neutral-200 hover:bg-neutral-50"
                }`}
              >
                <div className="text-sm font-semibold text-neutral-950">
                  Submit Anonymously (Recommended)
                </div>
                <div className="mt-1 text-xs text-neutral-500">
                  No name or personal details are displayed publicly.
                </div>
              </button>

              <button
                type="button"
                onClick={() => setAnonymous(false)}
                className={`rounded-lg border p-3.5 text-left transition-all cursor-pointer ${
                  !anonymous
                    ? "border-blue-600 bg-blue-50/50 ring-1 ring-blue-600"
                    : "border-neutral-200 hover:bg-neutral-50"
                }`}
              >
                <div className="text-sm font-semibold text-neutral-950">
                  Publicly Attributed
                </div>
                <div className="mt-1 text-xs text-neutral-500">
                  Display an optional first name or neighborhood label.
                </div>
              </button>
            </div>

            {!anonymous && (
              <div className="space-y-1.5 pt-1">
                <label
                  htmlFor="public-attribution"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Public display name (no email or phone number)
                </label>
                <Input
                  id="public-attribution"
                  maxLength={80}
                  value={publicAttributionName}
                  onChange={(e) => setPublicAttributionName(e.target.value)}
                  placeholder="e.g., Aarav M., Residents of Koramangala"
                />
              </div>
            )}

            <label className="flex items-start gap-2.5 pt-1 text-xs leading-relaxed text-neutral-600 cursor-pointer">
              <input
                type="checkbox"
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                required
                className="mt-0.5 h-4 w-4 rounded border-neutral-300 text-blue-600 focus:ring-blue-600"
              />
              <span>
                I understand that my submission may be summarized by AI,
                displayed publicly (without private personal information), and
                included in aggregated reports shared with public institutions,
                NGOs, and researchers. I acknowledge that LAUE cannot guarantee
                resolution of every submitted problem.
              </span>
            </label>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-2">
            <p className="text-xs text-neutral-500">
              No account required. Protected against spam &amp; duplicate floods.
            </p>
            <Button
              type="submit"
              size="lg"
              disabled={submitting}
              className="min-w-[200px]"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving &amp; Analyzing...
                </>
              ) : (
                "SUBMIT PROBLEM"
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
