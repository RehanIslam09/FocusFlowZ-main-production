# FocusFlowZ — Database, Auth & External Integrations

> **Note on Schema Discoverability**: This repository contains **no SQL migration files, Prisma schemas, or Supabase configuration directory (`supabase/`)**. Every table name, column name, relationship, and RPC listed below is reconstructed strictly from `.from(...)` and `.rpc(...)` queries observed in `src/`. Unknown server-side constraints (RLS policies, triggers, indexes, RPC definitions) are explicitly flagged for verification.

---

## 1. Environment Variables (Names Only)

No `.env` or `.env.example` file is present in the repository. Code references exactly three Vite environment variables:

| Variable Name | Referenced In | Purpose |
| :--- | :--- | :--- |
| `VITE_CLERK_PUBLISHABLE_KEY` | `src/main.jsx` | Initializes `<ClerkProvider publishableKey={...}>`. |
| `VITE_SUPABASE_URL` | `src/hooks/useSupabase.js` | Target Supabase project REST/RPC base URL. |
| `VITE_SUPABASE_ANON_KEY` | `src/hooks/useSupabase.js` | Public Supabase anonymous API key sent alongside the Clerk JWT. |

---

## 2. Authentication Architecture (Clerk + Supabase JWT)

1. `src/main.jsx` wraps the entire React tree in `<ClerkProvider publishableKey={clerkPubKey}>`. While Clerk initializes (`!isLoaded`), `ClerkLoadedApp` renders `<PremiumLoader isLoading={!isLoaded} />`.
2. `src/routes/AppRoutes.jsx` protects authenticated routes via Clerk's `<SignedIn>` / `<SignedOut><RedirectToSignIn /></SignedOut>`.
3. `src/components/SyncUser.jsx` runs on mount inside `App.jsx` and upserts `{ id: user.id, email: user.primaryEmailAddress?.emailAddress, username: user.username || null }` into Supabase's `users` table (`onConflict: "id"`).
4. `src/hooks/useSupabase.js` calls `getToken({ template: "supabase" })` from Clerk's `useAuth()` and passes `Authorization: Bearer ${token}` as a global header to `createClient(VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)`.

### Integration Caveats Observed in Code
- **No Token Refresh**: `useSupabase.js` creates a new Supabase client inside `useEffect` once on mount and stores it in React state. Clerk JWTs typically expire in ~60 seconds; long-lived pages (`FocusMode`, `NoteEditor`, `SessionDetail`) may experience expired JWTs (`401` / RLS failures) unless `createClient` uses an `accessToken` async callback or refreshes the token per request.
- **No `supabase` Error Surfacing on Missing Token**: If `getToken({ template: "supabase" })` returns `null`, `useSupabase` logs `console.warn("No Clerk token found")` and leaves `supabase === null`.

---

## 3. Discovered Supabase Schema

Queries across `src/` interact with **9 PostgreSQL tables** and **1 RPC function**.

```mermaid
erDiagram
    users ||--o{ sessions : "user_id"
    users ||--o{ focus_logs : "user_id"
    users ||--o{ user_notes : "user_id"
    users ||--o{ note_collections : "user_id"
    users ||--o| user_progress : "user_id"
    users ||--o| user_gems : "user_id"
    users ||--o{ user_badges : "user_id"
    users ||--o{ commission_completions : "user_id"
    sessions ||--o{ focus_logs : "session_id"
    note_collections ||--o{ note_collections : "parent_id"
    note_collections ||--o{ user_notes : "collection_id"
```

### Table-by-Table Column Inventory (Observed in Queries)

| Table | Columns Observed in Code | Operations Observed | Source Files |
| :--- | :--- | :--- | :--- |
| `users` | `id`, `email`, `username` | `upsert` (`onConflict: 'id'`), `delete` | `SyncUser.jsx`, `Profile.jsx` |
| `sessions` | `id`, `user_id`, `title`, `subject`, `goal`, `notes`, `notes_html`, `duration`, `difficulty`, `focus_type`, `date`, `ai_plan` (JSONB: `summary`, `tips`, `steps`, `steps_done`, `active_step_id`, `step_started_at`), `completed`, `is_completed`, `started_at`, `completed_at`, `created_at`, `updated_at` | `select`, `insert`, `update`, `delete` | `Dashboard.jsx`, `Sessions.jsx`, `CreateSession.jsx`, `SessionDetail.jsx`, `FocusMode.jsx`, `Analytics.jsx`, `FocusInsights.jsx`, `Profile.jsx` |
| `focus_logs` | `id`, `session_id`, `user_id`, `started_at`, `ended_at`, `duration`, `completed`, `state` (`'focused'` \| `'interrupted'`) | `select` (nested via `sessions`), `insert`, `delete` | `FocusMode.jsx`, `SessionDetail.jsx`, `Sessions.jsx`, `Profile.jsx` |
| `user_notes` | `id`, `user_id`, `title`, `subject`, `collection_id`, `tags` (`text[]`), `content` (JSONB TipTap doc), `word_count`, `font`, `links` (`text[]` / JSONB), `card_style` (JSONB), `is_pinned`, `created_at`, `updated_at` | `select`, `insert`, `update`, `delete` | `notesApi.js`, `useAutosave.js`, `NotesPage.jsx`, `NoteEditor.jsx`, `GraphView.jsx`, `FocusMode.jsx`, `SessionDetail.jsx`, `Sessions.jsx`, `CreateSession.jsx` |
| `note_collections` | `id`, `user_id`, `name`, `icon`, `color`, `parent_id`, `card_style` (JSONB) | `select`, `insert`, `update`, `delete` | `notesApi.js`, `NotesPage.jsx`, `NoteEditor.jsx` |
| `user_progress` | `user_id`, `total_xp`, `weekly_xp`, `current_streak`, `last_activity_date`, `level`, `last_seen_level`, `updated_at` | `select`, `upsert` (`onConflict: 'user_id'`) | `useUserProgress.js`, `useLevelUp.js` |
| `user_gems` | `user_id`, `gems`, `updated_at` | `select`, `upsert` (`onConflict: 'user_id'`) | `DailyCommissions.jsx`, `BadgeStore.jsx`, `useLevelUp.js` |
| `user_badges` | `user_id`, `badge_id`, `is_equipped` | `select`, `insert`, `update` | `BadgeStore.jsx`, `FocusInsights.jsx` |
| `commission_completions` | `id`, `user_id`, `commission_id`, `completed_date`, `xp_awarded`, `gems_awarded` | `select`, `insert` | `DailyCommissions.jsx` |

### Discovered RPC Functions

| RPC Name | Arguments | Caller | Purpose |
| :--- | :--- | :--- | :--- |
| `increment_gems` | `{ p_user_id: userId, p_amount: commission.rewardGems }` | `src/components/DailyCommissions.jsx` | Atomically increments a user's `user_gems.gems` balance on commission claim. |

---

## 4. Third-Party API & CDN Integrations

| Integration | Location | Mechanism | Current State |
| :--- | :--- | :--- | :--- |
| **Anthropic Messages API** (`claude-sonnet-4-20250514`) | `src/pages/CreateSession.jsx` (`callAI`), `src/pages/NoteEditor.jsx` (`handleAIContinue`) | Direct browser `fetch('https://api.anthropic.com/v1/messages', ...)` | **Broken**: Missing `x-api-key`, `anthropic-version`, and server-side proxy. Direct browser calls cannot safely hold a secret API key. |
| **Chart.js CDN (`4.4.1`)** | `src/components/SubjectBreakdown.jsx` | Inline `<script dangerouslySetInnerHTML>` injecting `cdnjs.cloudflare.com/.../chart.umd.js` | Functional when CDN is reachable, but bypasses bundled `chart.js` dependency and lacks Subresource Integrity (SRI). |
| **highlight.js CDN (`11.9.0`)** | `src/components/SessionNotesEditor.jsx` | Dynamically appends `<link>` + `<script>` from `cdnjs.cloudflare.com` | Functional when CDN is reachable, lacks SRI. |
| **Google Fonts** | Embedded `@import url(...)` inside component `<style>` tags across pages | CSS `@import` on component render | Loads `Playfair Display`, `IBM Plex Mono`, `Lora`, `Cormorant Garamond`, `JetBrains Mono`, `Cabinet Grotesk` (note: Cabinet Grotesk is not on Google Fonts, so it falls back unless loaded elsewhere!), `EB Garamond`, `Fraunces`, `Space Grotesk`, `Outfit`, `Inter`, `Libre Baskerville`. |
| **Browser Notifications API** | `src/pages/SessionDetail.jsx` | `new Notification('Focus session complete! 🎯', ...)` | Fires if `Notification.permission === 'granted'` (referenced icon `/favicon.ico` does not exist in `public/`—only `/favicon.svg` and `/icons.svg` exist). |

---

## 5. Unknowns Requiring Verification Against Live Environments

Because database DDL, RLS policies, and Clerk Dashboard config live outside this Git repository, the following items **cannot be verified from code alone** and must be checked directly in Supabase & Clerk:

1. **Row-Level Security (RLS) Policies**: Several client queries do **not** include `.eq('user_id', user.id)` (e.g., `Dashboard.jsx`, `Sessions.jsx`, `Analytics.jsx`, `NotesPage.jsx`, `NoteEditor.jsx`, `GraphView.jsx`, `useAutosave.js`). This is safe *only if* RLS policies on all 9 tables enforce `auth.jwt() ->> 'sub' = user_id` (or `request.jwt.claims`).
2. **Clerk JWT Template (`"supabase"`)**: Must be configured in Clerk to sign with Supabase's JWT secret and include `sub` matching Clerk `user.id` (text).
3. **`increment_gems` RPC Definition**: Exists only in Supabase SQL; needs verification that it checks `p_user_id` against the caller's JWT `sub` so users cannot credit gems to arbitrary user IDs or pass negative amounts.
4. **Cascade & Foreign-Key Rules**:
   - `notesApi.js` comments state `note_collections` child folders rely on `ON DELETE CASCADE`, while `user_notes.collection_id` is expected to nullify on collection delete (handled optimistically in `NotesPage.jsx` UI state, not explicitly updated in DB before delete).
   - `sessions.completed` vs `sessions.is_completed`: Both boolean columns are queried/written inconsistently across pages; schema defaults and triggers are unknown.
   - `user_notes.links`: `prompt.md` mentions `TEXT[]`, while `useGraphData.js` comments say `jsonb`. Actual PostgreSQL column type is unverified.
5. **Storage & CORS**: Whether `api.anthropic.com` or CDN domains are blocked by any target CSP headers on deployment.
