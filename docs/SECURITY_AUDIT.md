# FocusFlowZ — Security Audit

This audit strictly separates **verified findings** (directly evidenced in repository files or `npm audit`) from **architectural risks** (dependent on external Supabase/Clerk configuration not stored in Git). No secret values or `.env` files exist in the repository.

---

## 1. Authentication & Authorization Boundaries

### Verified Findings
1. **Stale Clerk JWT in `useSupabase` (`src/hooks/useSupabase.js`)** — **Medium Risk**
   - `useSupabase` calls `await getToken({ template: "supabase" })` once inside `useEffect` and passes the resulting token string in a static `global.headers.Authorization` option to `createClient()`.
   - Clerk session tokens are short-lived (default 60 seconds). Any session lasting longer than the token TTL without remounting the page (especially `FocusMode`, `SessionDetail`, or `NoteEditor` during long study/writing blocks) will send an expired JWT to Supabase, causing silent autosave/insert failures or RLS rejections.
2. **Client-Only Route Protection (`src/routes/AppRoutes.jsx`)** — **Informational**
   - `ProtectedRoute` wraps pages in Clerk's `<SignedIn>` / `<SignedOut><RedirectToSignIn /></SignedOut>`. Client-side route guards protect UI navigation only; real data authorization depends 100% on Supabase RLS.
3. **Incomplete Account Deletion (`src/pages/Profile.jsx`, lines 1584–1604)** — **Medium Risk (Data Hygiene / Privacy)**
   - `handleDelete` deletes rows only from `focus_logs`, `sessions`, and `users` before calling `await user.delete()`.
   - It **does not delete** user records from `user_notes`, `note_collections`, `user_badges`, `user_gems`, `user_progress`, or `commission_completions`, leaving PII/user-authored notes orphaned in Supabase after the Clerk identity is deleted.

---

## 2. Database Security & Client-Side Economy Integrity

### Verified Findings
1. **Client-Driven Economy Mutations (`BadgeStore.jsx`, `useLevelUp.js`, `DailyCommissions.jsx`)** — **High Risk (Business Logic / Tampering)**
   - `BadgeStore.jsx` (lines 840–853) computes `const newGems = gems - badge.cost` in the browser and directly upserts `user_gems` and inserts into `user_badges` from the client.
   - `useLevelUp.js` (lines 50–74) reads `user_gems`, adds `gems` in JS, and upserts `user_gems` and `user_progress.last_seen_level` from the client.
   - `DailyCommissions.jsx` writes `xp_awarded` and `gems_awarded` directly from client-side configuration into `commission_completions` and calls `supabase.rpc('increment_gems', { p_user_id: userId, p_amount: ... })`.
   - Because any authenticated user holds the `VITE_SUPABASE_ANON_KEY` and their own Clerk JWT, a user can issue direct PostgREST `PATCH`/`POST` requests to `user_gems`, `user_badges`, `user_progress`, or `commission_completions` to grant themselves arbitrary XP, levels, gems, or badges unless strictly blocked by RLS/triggers/server-side functions.
2. **Missing Client-Side `user_id` Filters on Reads & Mutations** — **Potential Critical Risk (Depends on Supabase RLS)**
   - Many queries omit `.eq('user_id', user.id)`:
     - `Dashboard.jsx` (`sessions`), `Sessions.jsx` (`sessions`, `focus_logs`), `Analytics.jsx` (`sessions`), `SessionDetail.jsx` (`sessions`), `NotesPage.jsx` (`user_notes`, `note_collections`), `NoteEditor.jsx` (`user_notes`, `note_collections`), `GraphView.jsx` (`user_notes`), `useAutosave.js` (`user_notes`).
   - If any table lacks strict Supabase RLS (`user_id = auth.jwt() ->> 'sub'`), all users' sessions and private notes would be readable/modifiable across accounts. **Must be verified immediately in Supabase.**
3. **Unvalidated `p_user_id` / `p_amount` in `increment_gems` RPC** — **Potential Risk (Unverified)**
   - `DailyCommissions.jsx` passes `p_user_id` from client state to `increment_gems`. If the Postgres function is `SECURITY DEFINER` and does not verify `p_user_id = auth.jwt() ->> 'sub'` and validate `p_amount` against server-side rules, any user could alter another user's gem balance.

---

## 3. Third-Party API & Credential Handling

### Verified Findings
1. **Unproxied Anthropic API Calls (`CreateSession.jsx:215`, `NoteEditor.jsx:1015`)** — **High Risk (Broken Integration / Future Key Exposure Risk)**
   - Both files call `https://api.anthropic.com/v1/messages` directly from client `fetch()`. Currently no API key is sent, so the feature is nonfunctional.
   - **Critical warning**: Never add `VITE_ANTHROPIC_API_KEY` to client-side code to fix this—any `VITE_*` variable is bundled in plaintext into `dist/` and exposed to every browser user. AI calls must be routed through a server-side proxy (e.g., Supabase Edge Function or backend API) that verifies the Clerk JWT first.
2. **No Hardcoded Secrets in Repo** — **Verified Clean**
   - `.gitignore` excludes `.env` and `.env.*` (except `!.env.example`). No `.env` files are tracked, and no secret keys appear in `src/`.

---

## 4. Input Validation, XSS & Supply-Chain Risks

### Verified Findings
1. **`dangerouslySetInnerHTML` in `Analytics.jsx` (lines 2088, 2130, 2180, 2353) & `SubjectBreakdown.jsx` (line 1016)** — **Low-to-Medium Risk**
   - `Analytics.jsx` renders HTML strings from `insights`, `optimizations`, `predictions`, and `narrative` via `dangerouslySetInnerHTML`. Current template interpolations use numeric stats, `stats.topDay` (weekday name), and `stats.patternType` (fixed enum), so no direct user-input string is currently interpolated—**however**, extending those templates with `session.title` or `session.subject` without escaping would introduce stored XSS.
   - `SubjectBreakdown.jsx` injects a `<script>` tag via `dangerouslySetInnerHTML` to load Chart.js from `cdnjs.cloudflare.com` without an `integrity` (SRI) hash.
2. **Custom `contentEditable` Paste & Markdown HTML Risks (`FocusMode.jsx` & `SessionNotesEditor.jsx`)** — **Medium Risk (Self-XSS / Stored XSS)**
   - `FocusMode.jsx` (`cleanPastedHTML`, line 213) sets `el.href = node.getAttribute('href') || '#'` without checking URL scheme (`javascript:` URLs are preserved in `<a>` tags). Its plain-text markdown paste handler (lines 840–849) interpolates pasted text directly into HTML strings (`<strong>$1</strong>`, etc.) without HTML-escaping `<` / `>` first.
   - `SessionNotesEditor.jsx` (`markdownToHTML`, line 238) converts `[label](url)` directly to `<a href="$2">$1</a>` without validating `http(s)://` protocols, and initializes `editorRef.current.innerHTML = value` directly from DB `notes_html`.
   - `SessionNotesEditor.jsx` also loads `highlight.js` `11.9.0` from `cdnjs.cloudflare.com` without Subresource Integrity (SRI).
3. **Dependency Vulnerabilities (`npm audit`)** — **High Risk**
   - `npm audit` against `package-lock.json` reports **25 vulnerabilities**: **3 critical**, **18 high**, **3 moderate**, **1 low**.
   - Notable affected packages:
     - **Critical**: `@clerk/shared` (transitive under `@clerk/clerk-react` — middleware route protection bypass / auth advisories), `vite` (dev server path traversal / arbitrary file read / Windows alternate-path advisories).
     - **High**: `@clerk/clerk-react`, `@tiptap/core` (`mergeAttributes` `__proto__` DOM attribute issue & ReDoS), `prosemirror-view` (paste XSS), `react-router` / `react-router-dom` (SSR/redirect/ReDoS advisories), `postcss`, `js-cookie`, `markdown-it`, `ws`, `zod`, `lodash-es`, `es-toolkit`.

---

## 5. Recommended Security Remediations (Prioritized)

1. **Verify & Harden Supabase RLS + `increment_gems` RPC (P0)**: Audit all 9 tables in Supabase to confirm strict `user_id = (auth.jwt() ->> 'sub')` RLS policies; add explicit `.eq('user_id', user.id)` defense-in-depth filters on client mutations/deletes; lock down `user_gems`, `user_badges`, `user_progress`, and `commission_completions` writes behind server-side RPCs or Edge Functions.
2. **Fix `useSupabase.js` Token Freshness (P0)**: Pass `accessToken: () => getToken({ template: 'supabase' })` (or refresh token dynamically) and memoize a stable Supabase client instead of capturing a one-time Bearer header on mount.
3. **Route AI Features Through a Server-Side Proxy (P0)**: Move Anthropic API calls to a Supabase Edge Function (or backend route) that validates the Clerk JWT and holds the Anthropic API key server-side.
4. **Sanitize HTML & Validate Link Protocols (P1)**: Replace `dangerouslySetInnerHTML` in `Analytics.jsx` with React JSX; escape `<`/`>` and enforce `https?://` on `<a href>` in `SessionNotesEditor.jsx` and `FocusMode.jsx` (or sanitize with DOMPurify); migrate `SubjectBreakdown.jsx` from CDN `<script>` injection to the bundled `chart.js` npm package.
5. **Complete Account Deletion & Patch Dependencies (P1/P2)**: Update `Profile.jsx` `handleDelete` (or a server-side deletion endpoint) to purge all 9 user-scoped tables; run `npm audit fix` and test upgrades for `@clerk/clerk-react`, `@tiptap/core`, `prosemirror-view`, `react-router-dom`, and `vite`.
