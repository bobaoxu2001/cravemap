# CraveMap 好吃GO

**AI food discovery and restaurant growth platform.**

CraveMap connects food lovers with restaurants that actually fit their taste — and gives restaurant owners the AI tools to grow their business. Two sides, one platform.

---

## For Diners

Find restaurants matched to your taste, mood, budget, and lifestyle — not just the most-reviewed ones.

- **Taste Passport** — set your flavor profile once; get personalized matches forever
- **Mood & Budget Fit** — filter by vibe, price, and what you're in the mood for
- **Real Check-ins** — see honest verdicts ("Worth It / Overhyped") from people with your taste
- **City Map** — browse spots near you across NYC, LA, Bay Area, Seattle, and Boston
- **Invite-only beta** — Founding Food Scout beta; enrollment counts are not verified

---

## For Restaurants — CraveMap Studio

Paste your menu. Get a full week of campaigns, customer insights, and dish recommendations — built for how restaurants actually market.

- **AI Menu Analysis** — dish positioning, pricing gaps, and customer fit from your menu text
- **7-Day Campaign Calendar** — ready-to-post captions, video scripts, and content ideas
- **Customer Insight Summary** — who's most likely to love your restaurant and what to say to bring them in
- **Recommendation Cards** — CraveMap surfaces your best dishes to nearby diners who match your vibe

Studio is in pilot. Free during early access.

---

## Quick Start

Use Node.js 22 or newer for Expo CLI's tar v8 dependency.

```bash
npm ci
npx expo start
```

The app runs in **mock mode** by default — no backend required. You'll see `[CraveMap] Running in MOCK mode` in the console.

---

## Enable Supabase (optional)

1. Create a project at [supabase.com](https://supabase.com).
2. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
3. Fill in your Supabase credentials from **Dashboard → Settings → API**:
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
   ```
4. Apply the SQL migrations in **Dashboard → SQL Editor**, in order:
   ```
   supabase/migrations/001_base_schema.sql
   supabase/migrations/002_ugc_compliance.sql
   supabase/migrations/003_studio_schema.sql
   supabase/migrations/004_studio_writes.sql
   supabase/migrations/005_revenue.sql
   supabase/migrations/006_evidence_rpc.sql
   supabase/migrations/007_verified_revenue_and_scoped_evidence.sql
   supabase/storage.sql
   supabase/seed.sql
   ```
5. Restart Expo.

For EAS builds, use EAS secrets instead of `.env`:
```bash
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_URL
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_ANON_KEY
```

---

## Enable CraveMap Studio AI (optional)

Studio runs in **demo mode** by default — no API key needed. Demo mode returns a realistic example analysis with a simulated delay.

To run live AI generation:

1. Deploy `supabase/functions/ai-proxy` with Supabase JWT verification enabled.
2. Set `GEMINI_API_KEY` as a Supabase server secret; optionally select `GEMINI_MODEL`.
3. Set `EXPO_PUBLIC_STUDIO_AI_ENABLED=true` in the app environment and sign in.
4. For live speech transcription, configure the server-only `OPENAI_API_KEY` and
   set `EXPO_PUBLIC_VOICE_AI_ENABLED=true`.

Provider keys belong only on the server. Public app variables are feature flags
and Supabase connection information. Never commit `.env`.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Expo SDK 54 + expo-router v6 |
| Language | TypeScript (strict) |
| UI | React Native 0.81 |
| Auth & DB | Supabase (Postgres + RLS) |
| Storage | Supabase Storage |
| Diner matching | Local keyword/taste rules; optional server-proxied speech transcription |
| Studio AI | Gemini configured server-side (menu analysis, campaign generation) |
| Navigation | expo-router file-based routing |

---

## Project Structure

```
app/
  index.tsx              # entry — routes unauthenticated users to /role-select
  role-select.tsx        # diner vs. restaurant choice
  onboarding/            # diner onboarding (taste passport setup)
  (tabs)/                # diner main tabs (home, map, saved, profile)
  studio/
    index.tsx            # Studio marketing landing
    onboarding.tsx       # merchant onboarding (menu + restaurant info)
    dashboard.tsx        # Studio module hub
    analysis.tsx         # AI Menu Analyzer results
    campaign.tsx         # AI Campaign Generator (7-day calendar)

src/
  services/
    studio/
      gemini.ts          # Gemini REST client (callGeminiStructured<T>)
      menuAnalysis.ts    # MenuAnalysisOutput types + prompt
      campaignGeneration.ts  # ContentCalendarItem types + prompt
      runMenuAnalysis.ts     # analysis orchestrator (fetch → persist → log)
      runCampaignGeneration.ts  # campaign orchestrator
      merchantOnboarding.ts     # merchant profile upsert

supabase/
  migrations/
    001_base_schema.sql  # users, restaurants, check-ins, rewards
    002_ugc_compliance.sql
    003_studio_schema.sql  # merchant_profiles, ai_menu_analyses, ai_campaigns, logs
    004_studio_writes.sql  # INSERT policies for client-side hackathon build
```

## AI credential boundary

Provider keys are never Expo public variables. Deploy `supabase/functions/ai-proxy`
with Supabase JWT verification enabled, set `GEMINI_API_KEY` / `OPENAI_API_KEY` as
server secrets, and enable the corresponding public feature flag. The proxy
validates the signed-in user through Supabase Auth, limits request sizes and
upstream timeouts, and redacts provider errors. It has not been deployed by this
local review; configure per-user quotas before opening paid inference broadly.
`npm test` exercises the handler with mocked upstreams and no paid API calls.

## Payment and evidence boundary

Apply migration `007_verified_revenue_and_scoped_evidence.sql` after migrations
001–006. Client payment reports remain pending and do not count as revenue.
Only a trusted server may mark a payment succeeded and set `verified_at` after
provider verification. No such webhook is deployed by this review. The evidence
RPC now runs with caller RLS and exposes only that merchant's records. Legacy
self-reported successes without verification remain excluded. USD summary
amounts never combine currencies.

SDK 54 remains pinned. The lockfile uses `.npmrc` to avoid installing unrelated
optional SDK 58 peers. Overrides cover PostCSS, image-size, URI parsing and tar.
The postinstall scripts adapt Metro to image-size v2 and
Expo CLI's template extractor to tar v8. Recheck both when upgrading Expo.
`npm ci`, `npm run typecheck`, `npm test` and a web export are the review gates.
Native iOS/Android builds still need device verification before distribution.

## Production backend status · 2026-11-05

Studio migrations 003–007 and the authenticated AI proxy are deployed. Production
merchant-isolation, payment-permission and HTTP authentication checks passed.
Live AI generation remains disabled until provider secrets are configured and a
provider call is verified. See [deployment details and repeatable checks](docs/BACKEND_DEPLOYMENT_2026-11-05.md).
