# FocusFlowZ — Code Quality, Performance, Accessibility & Responsiveness Audit

## 1. Lint & Build Results

### ESLint (`npm run lint`)
- **Result**: **FAILED** (Exit Code `1`)
- **Total**: **111 problems (93 errors, 18 warnings)** across **25 files** (`eslint.config.js`).

| Rule / Category | Count | Impact / Examples |
| :--- | :---: | :--- |
| `no-unused-vars` | 67 | Unused icons (`Icon`), dead helper functions (`computeXP` in `Dashboard.jsx`), unused state (`sessionReward`, `latestReward`, `generated`), unused imports (`buildCollectionsMap` in `EditorSidebar.jsx`, `useState` in `MiniGraph.jsx`). |
| `react-hooks/set-state-in-effect` | 10 | Synchronous `setState` inside `useEffect` (`useCommandPalette.js`, `Analytics.jsx`, `Dashboard.jsx` — triggers cascading re-renders under React 19 ESLint plugin). |
| `react-hooks/exhaustive-deps` | 10 | Missing hook dependencies (`SessionDetail.jsx`, `NoteEditor.jsx`, `NotesPage.jsx`, `FocusMode.jsx`). |
| Unused `eslint-disable` directives | 8 | Leftover `eslint-disable` comments in `SessionNotesEditor.jsx`. |
| `react-refresh/only-export-components` | 6 | Exporting non-component constants/helpers alongside components (`BadgeStore.jsx`, `EditorToolbar.jsx`, `SessionNotesEditor.jsx`, `SlashMenu.jsx`, `ThemeProvider.jsx`, `main.jsx`). |
| `react-hooks/purity` | 3 | Calling impure `Date.now()` / `Math.random()` directly during render (e.g., `SessionDetail.jsx:1399`, `FocusMode.jsx` success sparks). |
| `react-hooks/static-components` | 2 | Declaring `InsightIcon` component inline inside `Dashboard.jsx:3708` (and `Dashboard_backup.jsx`) during render, resetting state/mount every render. |
| Variable accessed before declaration | 2 | `react-hooks` compiler diagnostics where callbacks reference functions declared later. |
| `no-empty` / `no-self-assign` / `no-constant-condition` | 3 | One each (`SessionDetail.jsx:723` empty block, etc.). |

### Production Build (`npm run build`)
- **Result**: **PASSED** (Exit Code `0`, `2.24s`, Vite `v8.0.3`, `3,371` modules transformed).
- **Artifacts**:
  - `dist/index.html` — `0.47 kB` (gzip `0.30 kB`)
  - `dist/assets/index-M7NdOIBA.css` — `11.97 kB` (gzip `2.97 kB`)
  - `dist/assets/index-KH67lwBz.js` — `2,683.80 kB` (gzip `748.89 kB`)
- **Warning emitted**: Vite reports chunk > `500 kB` after minification and recommends `dynamic import()` / `codeSplitting`.

---

## 2. Code Quality & Maintainability Findings

1. **Monolithic Page Components**:
   - `Dashboard.jsx` (5,373 lines), `FocusInsights.jsx` (3,418 lines), `NotesPage.jsx` (2,557 lines), `Profile.jsx` (2,554 lines), `Analytics.jsx` (2,392 lines), `FocusMode.jsx` (2,136 lines), `Sessions.jsx` (2,019 lines), `SessionDetail.jsx` (1,965 lines), `CreateSession.jsx` (1,609 lines), and `NoteEditor.jsx` (1,550 lines) each combine styling, business logic, subcomponents, and page orchestration in single files.
2. **Dead Code & Backup Artifacts**:
   - `src/pages/Dashboard_backup.jsx` (5,373 lines, 174 KB) is an unreferenced duplicate of `Dashboard.jsx` with minor style/comment differences.
   - `src/components/XPRewardModal.jsx` (363 lines) is never imported anywhere.
   - `src/components/SessionRewardCard.jsx` is imported in `Dashboard.jsx` (line 76) with `latestReward` computed, but its JSX usage is commented out (lines 5175–5179).
   - `src/pages/FocusInsights.jsx` has four large UI sections commented out in JSX (`fi-hero-band`, `§4 CHARTS`, `§5 TIMELINE`, `§7 ALL SESSIONS`).
   - `src/assets/hero.png`, `src/assets/react.svg`, and `src/App.css` (0 bytes) are unused.
3. **Significant Logic Duplication**:
   - **WYSIWYG Editor**: `FocusMode.jsx` embeds a ~500-line `NotesEditor` implementation instead of using `src/components/SessionNotesEditor.jsx` (which `Sessions.jsx`, `SessionDetail.jsx`, and `CreateSession.jsx` already share).
   - **XP / Level / Streak / Heatmap Engines**: Defined in `src/hooks/useUserProgress.js` and duplicated independently across `Dashboard.jsx`, `FocusInsights.jsx`, `Analytics.jsx`, and `Profile.jsx`. Notably, `DailyProgressStrip` in `Dashboard.jsx` uses a 1 XP/min heuristic, `Analytics.jsx` forecasts assume a flat 50 XP/session, and `useUserProgress.js` uses `mins * 2 * difficultyMult + 50`—producing inconsistent numbers across pages.
   - **Graph Builder**: `buildGraph()` exists in `src/hooks/useGraphData.js`, is re-implemented locally inside `src/pages/NoteEditor.jsx` (line 117, computed at line 1082 and unused), and is re-implemented inside `src/components/MiniGraph.jsx`.
   - **Theme Hooks**: Both `src/context/ThemeProvider.jsx` (React Context) and `src/hooks/useTheme.js` (standalone `useState`) exist. `main.jsx` wraps `<ThemeProvider>`, while all pages/navbars import `hooks/useTheme.js`, so theme state is not shared via React Context across mounted components (e.g., toggling theme in `AppNavbar` updates `localStorage` and `.dark` on `<html>`, while a page's local `isDark` state from `useTheme()` does not re-render!).
4. **Inconsistent CSS Architecture**:
   - Massive `<style>{CSS}</style>` strings are injected per component mount, sometimes redefining `:root` and `.dark` variables with colliding token names (`--gold`, `--amber`, `--accent`, `--bg`, `--cream`, `--surface`) across routes.

---

## 3. Performance Findings

1. **2.68 MB Eager Main Bundle**: `src/routes/AppRoutes.jsx` statically imports every page—even public `/`, `/login`, and `/signup` routes download TipTap, Recharts, and `react-force-graph-2d` upfront.
2. **Repeated Network Requests via Inline `@import` Fonts**: Nearly every page injects `@import url('https://fonts.googleapis.com/...')` inside component `<style>` tags; also `Cabinet Grotesk` is requested from Google Fonts where it does not exist (silently falling back to system sans-serif).
3. **Unbounded / Heavy Client Computations**:
   - `Sessions.jsx`, `FocusInsights.jsx`, `Profile.jsx`, and `NotesPage.jsx` fetch all user rows without pagination (`.limit(100)` in `Dashboard.jsx` and `.limit(300)` in `Analytics.jsx` cap history, which silently truncates lifetime XP/streaks for heavy users).
   - `NoteEditor.jsx` calls `triggerSave()` inside a `useEffect` on mount whenever note metadata state hydrates, triggering an extra save cycle (`useAutosave` mitigates the network write only if the JSON snapshot matches `lastSavedRef`, which starts as `null` on mount—so the first hydration actually performs a redundant `UPDATE`!).
   - `SubjectBreakdown.jsx` polls `typeof window.Chart === 'undefined'` with `setTimeout(..., 100)` and injects a `<script>` via `dangerouslySetInnerHTML`.
4. **Per-Mount Supabase Clients**: Every component calling `useSupabase()` invokes `createClient(...)` inside `useEffect`, duplicating client instances across `SyncUser`, `AppNavbar` (if used), and pages.

---

## 4. Accessibility (a11y) Findings

1. **Clickable `<div>`s Without Keyboard Semantics**: Numerous interactive cards and rows (`NotesPage.jsx` cards, `EditorSidebar.jsx` note rows, `NoteEditor.jsx` backlink items, `FocusInsights.jsx` session chips) use `<div onClick={...}>` without `role="button"`, `tabIndex={0}`, or `onKeyDown` handlers.
2. **Missing `aria-label` / Form Associations**: Many icon-only buttons (`ne-tb-btn`, `xprm-close`, `np-icon-btn`, `sd` action buttons) rely solely on `title` attributes rather than `aria-label`, and custom `<select>`/`<input>` elements often use `div.label` instead of `<label htmlFor>`.
3. **Modal Focus Management**: Custom portals (`CommandPalette`, `LevelUpModal`, `XPRewardModal`, `NotesPage` modals, `Profile` delete modal) handle `Escape` in most places, but **do not trap keyboard focus** inside the dialog or restore focus to the trigger element on close, and lack `aria-modal="true"` / `role="dialog"` on several overlays.
4. **Color Contrast Risks**: Faint mono metadata labels (`--ink3` `#9c9283` on `#faf7f2`, or `rgba(255,255,255,0.2)`–`0.3` in `EditorSidebar` / `GraphView` dark UI) fall below WCAG AA 4.5:1 contrast ratios for small text (`0.42rem`–`0.56rem`).
5. **Motion Sensitivity**: `PremiumLoader.jsx` respects `@media (prefers-reduced-motion: reduce)`, whereas most other pages/modals do not disable continuous shimmer, orb drift, or spring animations for reduced-motion users.

---

## 5. Responsive Design Findings

1. **Critical Mobile Navigation Gap (`src/components/app/AppNavbar.jsx`)**:
   - Line 144 hides `.nav-links` at `@media (max-width: 640px) { .nav-links { display: none; } }`, and `AppNavbar` has **no mobile menu button or drawer** (unlike `components/landing/Navbar.jsx` which does implement a mobile drawer). Authenticated users on screens `<= 640px` cannot navigate to Dashboard, Sessions, Focus, Notes, Insights, or Analytics from the navbar.
2. **Desktop-First Fixed Widths in NoteEditor**:
   - `NoteEditor.jsx` fixes `height: 100vh; overflow: hidden` with a `220px` `EditorSidebar` + `265px` `ne-meta-sidebar` (`485px` combined sidebars), leaving cramped horizontal space on tablet/mobile viewports when both panels default to open (`showSidebar = true`, `showMeta = true`).
3. **Grid & Chart Responsiveness**:
   - `Dashboard.jsx`, `Analytics.jsx`, `NotesPage.jsx`, and `FocusInsights.jsx` include media queries for tablet/mobile stacking, and Recharts uses `ResponsiveContainer`, though fixed canvas dimensions in `MiniGraph` (`220x180`) and dense toolbar rows in `EditorToolbar` need verification on narrow viewports.
