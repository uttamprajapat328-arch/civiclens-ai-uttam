# CivicLens AI

AI-powered civic road damage reporting and accountability platform built for an MLH hackathon.

## Features (MVP)

- **Responsive Citizen Portal** (`/`, `/report`, `/complaints`, `/complaints/[id]`) with a clean blue-and-white UI.
- **Multilingual Support**: English (`en`), Hindi (`hi`), and Gujarati (`gu`) across UI, statuses, categories, and Gemma 4 prompt language.
- **Photo Evidence**: Capture directly with mobile camera (`capture="environment"`) or upload from gallery (JPG, PNG, WebP, max 3 photos, 5 MB each).
- **Permission-Based GPS Capture**: Captures coordinates, accuracy, and timestamp with clear fallback to manual landmark entry.
- **Server-Side Google Gemma 4 Integration**:
  - Uses `gemma-4-31b-it` (or `gemma-4-26b-a4b-it`) strictly via server Route Handler (`/api/analyze-damage`).
  - **Enforces Gemma 4 model IDs only** (rejects Gemini IDs).
  - **No fake AI results**: If `GEMMA_API_KEY` is not configured, the API returns HTTP `503` and the UI lets citizens write/edit manually.
- **Citizen Review Step**: Citizens must review photos, location, and generated/manual text and confirm before submitting.
- **Separate Admin Dashboard** (`/admin`, `/admin/complaints/[id]`):
  - Complaint statuses: `Submitted`, `Under Review`, `Assigned`, `In Progress`, `Awaiting Verification`, `Resolved`, `Rejected`.
  - **Mandatory Repair Evidence Gate**: Enforced in UI, API, and Postgres trigger (`supabase/schema.sql`) — admins must upload at least 1 repair evidence photo before moving to `Awaiting Verification` or `Resolved`.
  - **Audit History Timeline**: Records every status transition with actor, timestamp, evidence count, and required note.
- **Honest Scope**: SMS OTP and WhatsApp notifications are **not** configured in this MVP and are not claimed anywhere in the UI.

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   Fill in as needed (all secret keys stay server-side only):
   - `GEMMA_API_KEY` — API key with access to Google Gemma 4 (`gemma-4-31b-it` or `gemma-4-26b-a4b-it`).
   - `GEMMA_MODEL` — defaults to `gemma-4-31b-it`.
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET` (`complaint-photos`).
   - `ADMIN_ACCESS_KEY` — optional passcode guard for admin mutation endpoints during the hackathon.

3. **Set up Supabase (when ready)**
   - Run [supabase/schema.sql](supabase/schema.sql) in your Supabase SQL Editor.
   - Create a **private** Storage bucket named `complaint-photos` (`public = false`). The server uploads photos and generates short-lived signed read URLs (1-hour TTL) using `SUPABASE_SERVICE_ROLE_KEY`.
   - If Supabase env vars are left blank, CivicLens AI automatically uses a clearly-labeled local preview store (`.local-data/`) so you can still test the citizen + admin flows end-to-end.

4. **Run the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) for the citizen portal and [http://localhost:3000/admin](http://localhost:3000/admin) for the admin dashboard.

## Scripts

- `npm run dev` — start Next.js development server
- `npm run build` — production build
- `npm run start` — run production build
- `npm run typecheck` — TypeScript strict check
- `npm run lint` — ESLint check

## Security Notes

- `GEMMA_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `ADMIN_ACCESS_KEY` are strictly server-side (never prefixed with `NEXT_PUBLIC_`).
- For production deployment beyond the hackathon, replace the optional `ADMIN_ACCESS_KEY` header guard with Supabase Auth + role-based RLS policies.
