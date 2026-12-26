# FocusFlowZ — Functional Feature Inventory

Every feature below is classified strictly based on codebase inspection and build/lint verification using the milestone's status taxonomy:

- **IMPLEMENTED**: Working implementation verified through code inspection.
- **PARTIALLY IMPLEMENTED**: Core functionality exists, but important pieces or wiring are missing/broken.
- **INCOMPLETE**: Started or partially wired, not finished.
- **PLACEHOLDER**: UI or structure exists without meaningful backend/functional behavior.
- **NOT IMPLEMENTED**: Mentioned in internal documentation (`prompt.md`) or UI copy, with no implementation in `src/`.
- **UNVERIFIED**: Cannot establish runtime behavior without live Clerk/Supabase credentials (e.g., server-side RLS or RPC behavior).

---

## Summary Counts

| Status | Count |
| :--- | :---: |
| **IMPLEMENTED** | 21 |
| **PARTIALLY IMPLEMENTED** | 6 |
| **INCOMPLETE** | 2 |
| **PLACEHOLDER** | 1 |
| **NOT IMPLEMENTED** | 3 |
| **UNVERIFIED** | 1 |
| **Total Features Investigated** | **34** |

---

## 1. Authentication, Profile & App Shell

| Feature | Purpose | Relevant Files | Persistence | Status | Known Limitations & Recommended Improvements |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Clerk Auth & Route Guards** | Sign-in, sign-up, and protecting app routes | `src/main.jsx`, `src/routes/AppRoutes.jsx`, `src/pages/Login.jsx`, `src/pages/Signup.jsx` | Clerk session cookies/tokens | **IMPLEMENTED** | No 404 fallback route (`*`); relies on Clerk `template: "supabase"` JWT template configured in Clerk dashboard. |
| **Clerk-to-Supabase User Sync** | Upsert authenticated user into `users` table | `src/components/SyncUser.jsx`, `src/App.jsx` | `users` (`id`, `email`, `username`) | **IMPLEMENTED** | Runs on mount; logs errors to `console.error` silently without user retry UI. |
| **App Navigation & Theme Toggle** | Sticky header navigation + light/dark mode switch | `src/components/app/AppNavbar.jsx`, `src/hooks/useTheme.js`, `src/context/ThemeProvider.jsx` | `localStorage.theme` + `html.dark` | **PARTIALLY IMPLEMENTED** | `AppNavbar` hides `.nav-links` at `<=640px` with **no mobile hamburger drawer**, making app pages unreachable via nav on mobile. `ThemeProvider.jsx` context is bypassed by `hooks/useTheme.js`. |
| **Landing Page & Marketing Nav** | Public product showcase, scroll animations, CTA | `src/pages/Landing.jsx`, `src/components/landing/Navbar.jsx` | None | **IMPLEMENTED** | Contains static marketing counters (`12,400+` sessions, `3,200+` learners, testimonials). |
| **Profile Management & Account Deletion** | View lifetime stats, study archetype, edit name, delete account | `src/pages/Profile.jsx` | Clerk `user.update`/`delete`; Supabase `sessions`, `focus_logs`, `users` | **PARTIALLY IMPLEMENTED** | `handleDelete` only deletes `focus_logs`, `sessions`, and `users`—it leaves orphaned rows in `user_notes`, `note_collections`, `user_badges`, `user_gems`, `user_progress`, and `commission_completions`. Also duplicates XP/streak/heatmap logic. |

---

## 2. Study Sessions & Focus Execution

| Feature | Purpose | Relevant Files | Persistence | Status | Known Limitations & Recommended Improvements |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Session Creation (Form & Manual Plan)** | Create study sessions with subject, duration, difficulty, notes, and custom step plans | `src/pages/CreateSession.jsx` | `sessions`, `user_notes` | **PARTIALLY IMPLEMENTED** | Ignores `location.state.prefill` (from Duplicate) and `?plan=1` query param (from Dashboard). Inserts into `user_notes` without `collection_id` (unlike `SessionDetail` and `FocusMode`). |
| **AI Study Plan Generation ("Craft with Claude")** | Generate structured JSON study plan steps via Anthropic API | `src/pages/CreateSession.jsx` (`callAI`) | Stored in `sessions.ai_plan` if generated | **INCOMPLETE** | Calls `https://api.anthropic.com/v1/messages` directly from browser `fetch()` with no API key, no `x-api-key` / `anthropic-version` headers, and no backend proxy. Fails in production browsers. |
| **Sessions Library (List, Filter, Sort, Complete, Duplicate)** | Browse, search, filter, sort, mark complete, inline-edit notes, duplicate | `src/pages/Sessions.jsx` | `sessions`, `focus_logs`, `user_notes` | **PARTIALLY IMPLEMENTED** | Duplicate navigates with `state.prefill` which `CreateSession.jsx` never reads. |
| **Session Detail & Step Timer** | Run session timer (countdown/stopwatch), check off `ai_plan` steps, log focus intervals, auto-save notes, mark complete | `src/pages/SessionDetail.jsx` | `sessions`, `focus_logs`, `user_notes` | **IMPLEMENTED** | Completion validation can silently return without user feedback if neither time nor all steps are satisfied (`handleComplete` lines 992–1007). Uses `SessionNotesEditor` and syncs notes to `Session Notes` permanent folder. |
| **Free Focus Mode** | Distraction-free stopwatch/countdown timer, activity checklist, WYSIWYG notes, multi-table save | `src/pages/FocusMode.jsx` | `sessions`, `focus_logs`, `user_notes` | **IMPLEMENTED** | Embeds a ~500-line duplicate of `SessionNotesEditor` instead of importing it. Reads `pf_${userId}___permanent_focus_notes__` from `localStorage` (if user never visited `/notes`, `collection_id` is `null`). |

---

## 3. Intelligence, Analytics & Gamification

| Feature | Purpose | Relevant Files | Persistence | Status | Known Limitations & Recommended Improvements |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Dashboard Decision Engine** | Next-action card, fatigue alert, missed-day recovery, streak risk, recommendation card, smart insight ribbon | `src/pages/Dashboard.jsx` | Read-only from `sessions`; `localStorage` (`dailyGoalMins`); `sessionStorage` | **IMPLEMENTED** | Entirely heuristic/client-side (zero AI APIs). Has a dead duplicate `Dashboard_backup.jsx` and several unused state vars (`latestReward` / `SessionRewardCard` commented out). |
| **Dashboard Charts & Heatmap** | Weekly bar chart, focus-type Recharts donut, 12-week activity heatmap, daily goal ring | `src/pages/Dashboard.jsx` | Read-only from `sessions` | **IMPLEMENTED** | All metrics are recomputed client-side over latest 100 sessions (`.limit(100)`). |
| **Daily Progress Strip** | Compact top strip for XP today, sessions today, streak, goal % | `src/components/app/DailyProgressStrip.jsx`, `src/pages/Dashboard.jsx` | Derived from `sessions` | **IMPLEMENTED** | Uses a simplified XP calculation (`mins` / `0.5*mins`) that differs from `useUserProgress.js` (`mins*2*mult + 50`). |
| **Behavioral Analytics Report** | Monthly trends, Recharts Area/Bar/Donut charts, time-of-day bars, burnout/consistency/discipline scores, predictions, personal narrative | `src/pages/Analytics.jsx` | Read-only from `sessions` (`.limit(300)`) | **IMPLEMENTED** | Uses `dangerouslySetInnerHTML` for narrative/insight/prediction cards (mostly hardcoded templates, though `stats.topDay` and derived numbers are interpolated). Prediction XP formula assumes flat 50 XP/session, diverging from `useUserProgress`. |
| **Shared XP & Level Engine** | Canonical XP, level (1–50), title, and streak calculations + DB sync | `src/hooks/useUserProgress.js` | `user_progress` upsert | **IMPLEMENTED** | Only `Dashboard.jsx` calls `useUserProgress` with `persist: true`; other pages import helpers or duplicate formulas. |
| **Focus Insights & Achievements** | Level card, 18+ achievements, efficiency donut, focus-type breakdown | `src/pages/FocusInsights.jsx` | Read-only from `sessions` | **IMPLEMENTED** | Hero stats band, weekly/heatmap charts, timeline, and session library sections are commented out in JSX. |
| **Daily Commissions** | 7-day rotating daily quests (4/day) with XP and FocusGem rewards | `src/components/DailyCommissions.jsx`, `src/pages/FocusInsights.jsx` | `commission_completions`, `user_gems`, RPC `increment_gems` | **UNVERIFIED** | Client code checks duplicate claim and calls `supabase.rpc('increment_gems')`; falls back to client `gems + reward` in local state if RPC errors, but **RPC definition & RLS policies cannot be verified from repo** (no SQL migrations in repo). |
| **Level-Up Celebration & Gem Rewards** | Detects level-up vs `last_seen_level`, awards 50/75/100 gems, shows portal modal | `src/hooks/useLevelUp.js`, `src/components/LevelUpModal.jsx`, `src/pages/FocusInsights.jsx` | `user_progress.last_seen_level`, `user_gems` | **IMPLEMENTED** | Gem balance calculation reads and overwrites `user_gems.gems` client-side (race-prone vs RPC). |
| **FocusGem Badge Store** | Browse, filter, buy, equip, and unequip 18+ badges with rarity tiers | `src/components/BadgeStore.jsx`, `src/pages/FocusInsights.jsx` | `user_badges`, `user_gems` | **IMPLEMENTED** | Client-side balance check & write (`gems - badge.cost`) without server-side transaction or negative-balance guard in client UI beyond button disable. |
| **Subject Breakdown & Chart.js Donut** | Per-subject time, completion rate, focus score, 7d momentum, donut chart | `src/components/SubjectBreakdown.jsx`, `src/pages/FocusInsights.jsx` | Read-only from `sessions` | **IMPLEMENTED** | Loads `Chart.js 4.4.1` via an inline `<script dangerouslySetInnerHTML>` from `cdnjs.cloudflare.com` instead of importing the installed `chart.js` npm package. |
| **XP Reward Modal & Persistent Reward Card** | Post-session XP celebration modal & dashboard reward summary card | `src/components/XPRewardModal.jsx`, `src/components/SessionRewardCard.jsx` | None | **PLACEHOLDER** | `XPRewardModal` is never imported anywhere in `src/`. `SessionRewardCard` is imported in `Dashboard.jsx` but its JSX render block is commented out (lines 5175–5179). |

---

## 4. Knowledge Engine (Notes, Linking & Graph)

| Feature | Purpose | Relevant Files | Persistence | Status | Known Limitations & Recommended Improvements |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Notes Explorer (Grid/List, Search, Sort, Pin)** | Browse notes & folders, global search across title/subject/tags/content/links, pin notes | `src/pages/NotesPage.jsx`, `src/lib/notesApi.js` | `user_notes`, `note_collections` | **IMPLEMENTED** | Full-text search scans in-memory JSON snippets on already-fetched notes. |
| **Hierarchical Nested Folders** | Infinite-depth folders with breadcrumb navigation, recursive sidebar tree, permanent folders | `src/pages/NotesPage.jsx`, `src/lib/collectionTree.js`, `src/components/EditorSidebar.jsx` | `note_collections` (`parent_id`) | **IMPLEMENTED** | Permanent folders (`Session Notes`, `Focus Notes`) are identified by name+icon fingerprint and cached in `localStorage`. |
| **Card Customization System** | Customize note & folder card background, accent color, font, emoji, glow | `src/pages/NotesPage.jsx` (`CardCustomizer`) | `user_notes.card_style`, `note_collections.card_style` | **IMPLEMENTED** | Works for both notes and collections in grid view. |
| **Rich TipTap Note Editor** | Block editing, headings, lists, checklists, tables, callouts, code blocks, 11 inline fonts, bubble menu, slash menu, block hover menu | `src/pages/NoteEditor.jsx`, `src/hooks/useEditorConfig.js`, `src/components/EditorToolbar.jsx`, `src/components/SlashMenu.jsx`, `src/components/BlockMenu.jsx` | `user_notes` via `useAutosave` | **IMPLEMENTED** | `BlockMenu` drag handle (`GripVertical`) is visual-only; reordering is done via the `⋮` Up/Down popover buttons. `NoteEditor` selects all text on load to apply `font` mark (`selectAll().setFontFamily(...)`). |
| **Debounced Autosave** | 1200ms debounced save with `AbortController` and 3x exponential backoff | `src/hooks/useAutosave.js` | `user_notes` | **IMPLEMENTED** | `NoteEditor` triggers `triggerSave()` inside a `useEffect` on initial note load because `[title, subject, collectionId, tags, font]` change when hydrated. |
| **Internal `[[WikiLinks]]` & Backlinks** | `[[` autocomplete menu, `InternalLinkMark` TipTap mark, click-to-navigate, "Referenced by" & "Links to" panels, card backlink badges | `src/extensions/InternalLinkMark.js`, `src/pages/NoteEditor.jsx`, `src/pages/NotesPage.jsx` | `user_notes.links` (`text[]`/JSONB) | **PARTIALLY IMPLEMENTED** | Unresolved raw `[[text]]` links are parsed as fallback (`noteId: null`), so they aren't persisted in `links[]` and don't convert into `InternalLinkMark` automatically on paste/typing without selecting from the menu. Also `NoteEditor` does not visually apply `.unresolved` class to broken `InternalLinkMark` spans whose target note was deleted. |
| **AI "Continue Writing" in NoteEditor** | Slash command `/ai-continue` to extend note prose with Claude | `src/pages/NoteEditor.jsx` (`handleAIContinue`) | Saves into note content on update | **INCOMPLETE** | Calls `https://api.anthropic.com/v1/messages` directly from browser `fetch()` with no API key, no required headers, and no backend proxy. |
| **Session Notes Editor (Reusable WYSIWYG)** | Custom `contentEditable` editor with Markdown paste/export, Find & Replace (`Ctrl+H`), highlight.js CDN syntax highlighting | `src/components/SessionNotesEditor.jsx` | Used in `SessionDetail.jsx`, `Sessions.jsx`, `CreateSession.jsx` | **IMPLEMENTED** | Uses deprecated `document.execCommand`, loads `highlight.js` from external CDN, and `cleanPastedHTML` allows `<a href>` without stripping `javascript:` URIs. |
| **Global Command Palette (`Cmd/Ctrl+K`)** | Fuzzy search across notes, folders, tags, plus recent searches & quick actions | `src/components/CommandPalette.jsx`, `src/hooks/useCommandPalette.js`, `src/utils/searchUtils.js` | `localStorage.cp_recent_searches` | **PARTIALLY IMPLEMENTED** | Only mounted on `NotesPage.jsx` and `NoteEditor.jsx`—not globally available from `Dashboard`, `Sessions`, `Analytics`, `FocusMode`, or `AppNavbar`. |
| **2D Knowledge Graph (`/graph` & MiniGraph)** | Full-screen force-directed graph with hover/select neighbor highlighting, search, zoom controls, and sidebar MiniGraph | `src/components/GraphView.jsx`, `src/components/MiniGraph.jsx`, `src/hooks/useGraphData.js` | Read-only from `user_notes` | **IMPLEMENTED** | Graph nodes only show notes (`user_notes`); isolated/session-only notes without `links` appear as floating disconnected nodes. `MiniGraph` rebuilds graph data locally instead of calling `useGraphData`. |

---

## 5. Features Mentioned in `prompt.md` / Docs but Absent from Implementation

| Feature | Source Mention | Current State in Codebase | Status |
| :--- | :--- | :--- | :--- |
| **Block IDs on Top-Level TipTap Nodes** | `prompt.md` Section 7 ("Add block IDs to top-level nodes") | Not present in `useEditorConfig.js` or any extension. | **NOT IMPLEMENTED** |
| **Related Notes Suggestions on NotesPage** | `prompt.md` Section 8B ("Related notes based on shared links / shared tags") | `NotesPage.jsx` renders backlink counts on cards, but no "Related notes" panel or computation exists. | **NOT IMPLEMENTED** |
| **Dedicated `linkUtils.js` Module** | `prompt.md` Section 10 ("Add if needed: `linkUtils.js`") | `extractWikiLinks` and `useBacklinks` remain inline inside `src/pages/NoteEditor.jsx`; `useBacklinkCounts` remains inline inside `src/pages/NotesPage.jsx`. | **NOT IMPLEMENTED** |
