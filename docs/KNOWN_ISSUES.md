# FocusFlowZ — Known Issues, Defects & Risks

All entries below are verified directly from repository source code, lint output, or build output.

---

## 1. Confirmed Defects

### KI-001 — AI Study Plan & AI "Continue Writing" Fail From Browser (No Proxy / Missing Auth Headers)
- **Severity**: Critical (Core advertised feature broken)
- **Files**: `src/pages/CreateSession.jsx` (`callAI`, lines 215–222), `src/pages/NoteEditor.jsx` (`handleAIContinue`, lines 1015–1029)
- **Description**: Both functions issue direct browser `fetch('https://api.anthropic.com/v1/messages', ...)` POST requests with only `'Content-Type': 'application/json'`. No `x-api-key`, `anthropic-version`, or server-side proxy exists.
- **Reproduction**: Open `/create-session`, fill details, choose "Generate with AI", or open `/notes/:id` and run `/ai-continue` in SlashMenu. The network call fails with HTTP 401 / CORS error.

### KI-002 — `AppNavbar` Hides All Navigation Links on Mobile (`<= 640px`) With No Fallback Menu
- **Severity**: High (Mobile UX blocker)
- **File**: `src/components/app/AppNavbar.jsx` (lines 144–146, 237–312)
- **Description**: `@media (max-width: 640px)` sets `.nav-links { display: none; }`, and unlike `src/components/landing/Navbar.jsx`, `AppNavbar` renders no mobile hamburger button or drawer.
- **Reproduction**: Open any authenticated page (e.g. `/dashboard`) at viewport width `<= 640px`. Only logo, theme button, and profile initials remain visible.

### KI-003 — ESLint Fails With 111 Problems (93 Errors, 18 Warnings)
- **Severity**: High (CI / Code quality gate broken)
- **File**: Repository-wide across 25 files (`npm run lint`)
- **Description**: `npm run lint` exits with code 1 due to 67 `no-unused-vars`, 10 `react-hooks/set-state-in-effect`, 10 `react-hooks/exhaustive-deps`, 8 unused disable directives, 6 `react-refresh/only-export-components`, 3 `react-hooks/purity`, 2 `react-hooks/static-components`, 2 declaration-order errors, and 3 miscellaneous errors.
- **Reproduction**: Run `npm run lint`.

### KI-004 — `CreateSession` Ignores Duplicate Prefill State & `?plan=1` Query Parameter
- **Severity**: Medium (Broken cross-page workflows)
- **Files**: `src/pages/Sessions.jsx` (line 1412), `src/pages/Dashboard.jsx` (lines 5123, 5332), `src/pages/CreateSession.jsx` (lines 1226–1246)
- **Description**: `Sessions.jsx` `handleDuplicate` navigates to `/create-session` with `{ state: { prefill: ... } }`, and `Dashboard.jsx` navigates to `/create-session?plan=1`. `CreateSession.jsx` never imports `useLocation` or `useSearchParams` and always initializes an empty form at `step = 'form'`.
- **Reproduction**: Click the Duplicate (`Copy`) button on any session card in `/sessions` or click "Session Plan" on `/dashboard`; `/create-session` opens blank.

### KI-005 — Dual Theme State Desynchronizes Dark Mode Across Components
- **Severity**: Medium (UI bug)
- **Files**: `src/context/ThemeProvider.jsx`, `src/hooks/useTheme.js`, `src/components/app/AppNavbar.jsx`, `src/pages/FocusInsights.jsx`, `src/pages/NoteEditor.jsx`, `src/pages/NotesPage.jsx`, `src/pages/Analytics.jsx`, `src/pages/Profile.jsx`
- **Description**: `main.jsx` mounts `<ThemeProvider>`, but `AppNavbar` and all pages import `hooks/useTheme.js` (a standalone `useState` hook instead of `useContext`). Toggling theme inside `AppNavbar` updates `document.documentElement.classList` and `localStorage`, but does not update the `theme` state inside the active page (affecting JS-computed props like `isDark` passed to `BadgeStore`, `DailyCommissions`, `SubjectBreakdown`, `LevelUpModal`, and `Chart.js` border colors).
- **Reproduction**: Open `/insights`, click the theme toggle in `AppNavbar` vs the toggle in the page topbar; `isDark`-driven JS colors do not update until reload.

### KI-006 — Account Deletion Leaves Orphaned User Data in 6 Supabase Tables
- **Severity**: High (Privacy / Data integrity)
- **File**: `src/pages/Profile.jsx` (`handleDelete`, lines 1584–1604)
- **Description**: Deletes rows from `focus_logs`, `sessions`, and `users` before deleting the Clerk account, but leaves rows in `user_notes`, `note_collections`, `user_badges`, `user_gems`, `user_progress`, and `commission_completions`.

### KI-007 — Stale Clerk JWT Captured on Mount in `useSupabase`
- **Severity**: High (Silent write failure on long sessions)
- **File**: `src/hooks/useSupabase.js` (lines 12–43)
- **Description**: Calls `getToken({ template: "supabase" })` once inside `useEffect` and freezes that JWT in `createClient(..., { global: { headers: { Authorization } } })`. Long-running timers (`FocusMode`, `SessionDetail`) or long editing sessions (`NoteEditor`) outlive default 60s Clerk JWT lifetimes.

### KI-008 — Client-Side Economy Writes (`user_gems`, `user_badges`, `user_progress`)
- **Severity**: High (Security / Anti-tamper)
- **Files**: `src/components/BadgeStore.jsx`, `src/hooks/useLevelUp.js`, `src/components/DailyCommissions.jsx`
- **Description**: Gem balances and badge purchases are computed and written directly from browser state (`user_gems`, `user_badges`), exposing them to client tampering unless restricted by server-side Postgres functions and strict RLS.

---

## 2. Incomplete Implementations & Broken Wiring

1. **Non-Functional Drag Handle in `BlockMenu.jsx`**: Renders a `GripVertical` icon titled `"Drag to reorder"`, while a code comment admits drag-and-drop is omitted (`actual DnD omitted without paid extension`). Reordering only works via the `⋮` Up/Down buttons.
2. **Note Creation in `CreateSession.jsx` Omits `collection_id`**: Unlike `SessionDetail.jsx` (syncs to `Session Notes` folder) and `FocusMode.jsx` (syncs to `Focus Notes` folder), `CreateSession.jsx` (line 1336) inserts into `user_notes` with no `collection_id`, leaving session notes uncategorized at root.
3. **`NoteEditor.jsx` Selects All Text on Load & Saves Immediately**: Lines 861–880 select the entire TipTap document on load (`selectAll().setFontFamily(fontDef.stack)`) if a font is set, and line 900 triggers `triggerSave()` immediately on metadata hydration.
4. **Unresolved `[[wikilinks]]` Styling & Persistence Gap**: `NoteEditor.jsx` CSS styles `.ne-internal-link.unresolved`, and `extractWikiLinks` falls back to raw `[[text]]` with `noteId: null`, but raw `[[text]]` is never rendered with `.ne-internal-link.unresolved` or auto-converted to `InternalLinkMark`, and deleted target notes aren't flagged visually.
5. **Commented-Out / Orphaned Components**:
   - `XPRewardModal.jsx` is unused.
   - `SessionRewardCard.jsx` is wired in `Dashboard.jsx` (`latestReward`) but commented out in JSX.
   - `Dashboard_backup.jsx` (5,373 lines) duplicates `Dashboard.jsx`.
   - `CommandPalette` (`Cmd/Ctrl+K`) is only mounted on `/notes` and `/notes/:id`.
6. **Missing `/favicon.ico`**: `SessionDetail.jsx:966` references `/favicon.ico` in browser `Notification` options, whereas `public/` only contains `favicon.svg` and `icons.svg`.
7. **Inconsistent `completed` vs `is_completed` Columns**: `Sessions.jsx` and `SessionDetail.jsx` read/write `completed` (and `focus_logs.completed`), while `Dashboard.jsx`, `Analytics.jsx`, `FocusInsights.jsx`, and `Profile.jsx` check `s.completed || s.is_completed`.

---

## 3. Potential Risks & Unverified Areas

- **Supabase RLS Policies & `increment_gems` RPC**: No SQL migrations exist in Git; RLS enforcement on all 9 tables and authorization checks inside `increment_gems` must be audited in the Supabase dashboard.
- **25 `npm audit` Advisories (3 Critical, 18 High)**: Affecting `@clerk/clerk-react` / `@clerk/shared`, `vite`, `@tiptap/core`, `prosemirror-view`, `react-router-dom`, `postcss`, `ws`, `zod`, etc.
- **2.68 MB Single JS Bundle**: No route-level lazy loading (`React.lazy`); initial load includes `react-force-graph-2d`, `recharts`, and TipTap.
- **CDN Runtime Dependencies**: `SubjectBreakdown.jsx` injects Chart.js `4.4.1` via `<script dangerouslySetInnerHTML>` and `SessionNotesEditor.jsx` loads `highlight.js` `11.9.0` from `cdnjs.cloudflare.com` without SRI hashes.
- **XSS Hardening Needed on `contentEditable` Editors & `Analytics.jsx`**: `cleanPastedHTML` / `markdownToHTML` do not validate `href` URL schemes against `javascript:`, and `Analytics.jsx` uses `dangerouslySetInnerHTML`.
- **Zero Automated Tests**: No unit, integration, or E2E test coverage exists; regressions cannot be caught automatically.
