# LAUE — International Civic Technology Platform

> **"TIRED OF BEING IGNORED? MAKE YOUR VOICE HEARD."**  
> A place to share the problems affecting your community. Together, we make the issues that matter harder to overlook.

LAUE is a full-stack international civic technology platform built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase PostgreSQL + pgvector**, **OpenAI API**, **Recharts**, and **pdf-lib**.

---

## Core Architecture & Features

### 1. Public Website & Global Country Selector
- **Global Country Selector (`LAUE — All Countries` + 249 ISO 3166-1 alpha-2 countries)**:
  - `LAUE — All Countries` is strictly a virtual global aggregation filter (`ALL`), never stored as a fake country record.
  - Selecting any country (e.g., `India` / `IN`, `United States` / `US`, `United Kingdom` / `GB`) filters database queries by ISO 3166-1 alpha-2 `country_code` and unlocks State/Province, District/Region, and City/Town filtering.
  - Selection persists across SSR and client navigation via cookies (`laue_country`) and URL query parameters (`?country=IN`).
- **Public Pages**:
  - `/` — Homepage (Hero, live database pulse, How It Works, Categories, Recent Reports & Recurring Groups, Mission)
  - `/submit` — Distraction-free, no-account problem submission with auto-populated country, State/City lookup, optional category, secure image upload, anonymous/attributed option, spam protection, rate limiting, and explicit consent
  - `/explore` — Searchable explorer with category, country, state, district, and city filters, Recharts visualizations, recurring problem groups, and transparency notices
  - `/countries` & `/countries/[code]` — International directory and per-country deep-dive analytics
  - `/how-it-works`, `/mission`, `/about`, `/privacy`, `/terms`, `/contact`

### 2. AI Categorization & Semantic Similarity (`OpenAI` + `pgvector`)
- Server-side OpenAI integration (`src/lib/ai/process-submission.ts`):
  - Classifies submissions across active database categories (`Infrastructure`, `Healthcare`, `Education`, `Environment`, `Transportation`, `Public Services`, `Employment`, `Water and Sanitation`, `Safety`, `Other`, plus admin-added categories).
  - Generates neutral, meaning-preserving summaries (never asserting unverified allegations as verified facts).
  - Extracts topical keywords and generates `1536`-dimension embeddings (`text-embedding-3-small`).
  - Matches similar submissions and problem group centroids in Supabase via `pgvector` HNSW cosine similarity (`match_similar_problem_groups`), factoring in country isolation, category alignment, and city/district/state proximity.
  - Safely preserves original submissions if AI processing fails or `OPENAI_API_KEY` is unconfigured, with single and batch retry controls in the admin dashboard.

### 3. Private Administrator Workspace (`/admin/*`)
- Completely isolated SaaS interface protected by **Next.js `src/proxy.ts`**, **server-side `requireAdminPage` / `requireAdminApi` verification**, **Supabase Auth**, **Supabase Row Level Security (RLS)**, and the **`admin_users` email allowlist**.
- No public admin registration route exists.
- **Role-Based Access Control**:
  - `SUPER_ADMIN`: Full access, authorize/revoke admin emails, manage categories, configure platform settings, manage submissions, analytics, AI insights, reports, and organizations.
  - `ADMIN`: View/review submissions, review AI classifications, access analytics, generate reports, manage permitted submissions and organizations. Cannot create or remove `SUPER_ADMIN` accounts or alter platform governance settings.
- **Routes**:
  - `/admin/login` (Password, Magic Link, Password Reset)
  - `/admin/dashboard`
  - `/admin/submissions`
  - `/admin/countries`
  - `/admin/analytics`
  - `/admin/ai-insights`
  - `/admin/reports` (with **PDF** & **CSV** downloads and human approval gate)
  - `/admin/organizations` (with `drafted -> reviewed -> approved -> sent -> acknowledged` outreach tracking)
  - `/admin/categories`
  - `/admin/admin-users` (`SUPER_ADMIN` only)
  - `/admin/settings`

---

## Environment Variables

Copy `.env.example` to `.env.local` and supply your credentials:

| Variable | Required | Exposure | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Optional | Public | Canonical site URL (e.g. `http://localhost:3000`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Public | Supabase anon/publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | **Server only** | Privileged Supabase service key (never exposed to browser) |
| `OPENAI_API_KEY` | Yes (for AI) | **Server only** | OpenAI API key for categorization, summaries, and embeddings |
| `OPENAI_CHAT_MODEL` | Optional | **Server only** | Default: `gpt-4o-mini` |
| `OPENAI_EMBEDDING_MODEL` | Optional | **Server only** | Default: `text-embedding-3-small` |
| `SUBMISSION_IP_SALT` | Recommended | **Server only** | Secret HMAC salt for hashed rate-limit fingerprints |
| `INITIAL_SUPER_ADMIN_EMAIL` | Setup only | CLI only | Used by `npm run setup:admin` |

---

## Database Setup (Supabase PostgreSQL + pgvector)

1. Create a new Supabase project.
2. Run the SQL migrations in `supabase/migrations/` in exact numerical order (via `supabase db push` or the Supabase SQL Editor):
   1. `supabase/migrations/0001_initial_schema.sql`
   2. `supabase/migrations/0002_rls_and_security.sql`
   3. `supabase/migrations/0003_vector_and_analytics_functions.sql`
   4. `supabase/migrations/0004_seed_categories_and_settings.sql`

---

## Secure Initial `SUPER_ADMIN` Setup

Public sign-up for administrators is strictly disabled. Provision your first `SUPER_ADMIN` manually from your terminal after configuring `.env.local`:

```bash
npm run setup:admin -- your-email@domain.org
```

Or interactively:

```bash
npm run setup:admin
```

The script uses `SUPABASE_SERVICE_ROLE_KEY` locally to create/verify the Supabase Auth user and insert/promote that email in `public.admin_users` with `role = 'SUPER_ADMIN'`.

---

## Local Development, Testing & Deployment

```bash
# Install dependencies
npm install

# Run typecheck, lint, and tests
npm run typecheck
npm run lint
npm test

# Start development server
npm run dev

# Production build
npm run build
npm start
```

### Deploying to Vercel
1. Push repository to GitHub/GitLab/Bitbucket and import into Vercel.
2. Add all environment variables from `.env.example` in Vercel Project Settings.
3. Configure `NEXT_PUBLIC_SITE_URL` to your production domain and add `https://your-domain.com/admin/auth/callback` to Supabase Auth Redirect URLs.

---

## Configuration Status & Disclosures
- **When Supabase environment variables are absent**: The public UI gracefully renders empty states (`0` counts) and setup notices without fabricating mock submissions or analytics; live database writes and admin login require valid Supabase credentials and applied migrations.
- **When `OPENAI_API_KEY` is absent**: Submissions still save cleanly in Supabase with `ai_status = 'failed'` / `'pending'` and can be retried individually or in batch from `/admin/ai-insights` once an OpenAI key is added; LAUE never generates fake AI outputs.
