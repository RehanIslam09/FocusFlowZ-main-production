# FocusFlowZ — Technical Architecture

## 1. Architectural Style

FocusFlowZ is a **client-side React 19 Single-Page Application (SPA)** bundled with **Vite 8**. It follows a **page-centric (monolithic page) architecture** backed by two managed SaaS platforms:

- **Clerk** (`@clerk/clerk-react`) for authentication, session management, user profile mutations, and minting Supabase-compatible JWTs.
- **Supabase** (`@supabase/supabase-js`) as the direct-from-browser PostgreSQL Data API (PostgREST) with Row-Level Security (RLS) and at least one PostgreSQL RPC (`increment_gems`).

There is **no custom backend service** in this repository. All business logic—XP calculations, streak derivation, fatigue detection, recommendation heuristics, rich-text parsing, graph construction, and fuzzy search—runs inside browser memory on fetched Supabase rows.

---

## 2. High-Level System Architecture

```mermaid
flowchart TB
    subgraph Browser["Client SPA (React 19 + Vite 8)"]
        Entry["src/main.jsx<br/>ClerkProvider + BrowserRouter + ThemeProvider"]
        Sync["SyncUser.jsx<br/>Upserts Clerk user -> Supabase users"]
        Router["src/routes/AppRoutes.jsx<br/>Public & Protected Routes"]

        subgraph Pages["Pages (src/pages/*)"]
            Public["Landing / Login / Signup"]
            Core["Dashboard / Sessions / SessionDetail / CreateSession / FocusMode"]
            Intel["Analytics / FocusInsights / Profile"]
            Knowledge["NotesPage / NoteEditor / GraphView"]
        end

        subgraph Shared["Hooks, Libs & Components"]
            SupaHook["useSupabase.js<br/>Clerk JWT -> Supabase Client"]
            Progress["useUserProgress.js / useLevelUp.js"]
            EditorCfg["useEditorConfig.js + InternalLinkMark.js + useAutosave.js"]
            TreeLib["collectionTree.js / notesApi.js / useGraphData.js / searchUtils.js"]
        end
    end

    subgraph External["External Services"]
        Clerk["Clerk Auth API<br/>(Session + JWT template: 'supabase')"]
        Supabase["Supabase PostgREST + Postgres<br/>(9 tables + increment_gems RPC)"]
        Anthropic["Anthropic Messages API<br/>(Direct browser fetch — NO proxy/key)"]
        CDN["cdnjs.cloudflare.com + Google Fonts<br/>(Chart.js 4.4.1, highlight.js 11.9.0, Fonts)"]
    end

    Entry --> Sync
    Entry --> Router
    Router --> Pages
    Pages --> Shared
    SupaHook -->|getToken| Clerk
    SupaHook -->|Bearer JWT| Supabase
    Sync -->|upsert users| Supabase
    Core -->|CRUD sessions, focus_logs, user_notes| Supabase
    Intel -->|read sessions, write badges/gems/commissions| Supabase
    Knowledge -->|CRUD user_notes, note_collections| Supabase
    Core -.->|Broken unauthenticated browser POST| Anthropic
    Knowledge -.->|Broken unauthenticated browser POST| Anthropic
    Intel -->|Runtime script tag| CDN
    Core -->|Runtime script/link tags| CDN
```

---

## 3. Repository Directory Structure

```text
FocusFlowZ-main-production/
├── index.html                      # Root HTML mount (#root)
├── package.json                    # Dependencies & npm scripts (dev, build, lint, preview)
├── vite.config.js                  # Vite + @vitejs/plugin-react + @tailwindcss/vite
├── eslint.config.js                # ESLint 9 flat config (recommended, react-hooks, react-refresh)
├── prompt.md                       # Design/engineering prompt spec for Knowledge Engine
├── public/
│   ├── favicon.svg
│   └── icons.svg
└── src/
    ├── main.jsx                    # App bootstrap, ClerkProvider, BrowserRouter, ThemeProvider
    ├── App.jsx                     # Renders <SyncUser /> and <AppRoutes />
    ├── App.css                     # Empty file (0 bytes)
    ├── index.css                   # Tailwind v4 import + dark variant selector
    ├── assets/
    │   ├── hero.png                # Unused template/asset file
    │   └── react.svg               # Unused Vite template asset
    ├── components/
    │   ├── app/
    │   │   ├── AppNavbar.jsx       # Sticky app header, nav links, theme toggle, Clerk avatar link
    │   │   └── DailyProgressStrip.jsx # Compact daily XP/sessions/streak strip
    │   ├── landing/
    │   │   └── Navbar.jsx          # Marketing navbar with scroll state & mobile drawer
    │   ├── BadgeStore.jsx          # FocusGem badge marketplace + equip/unequip
    │   ├── BlockMenu.jsx           # Hover block actions (up/down/duplicate/delete) for TipTap
    │   ├── CommandPalette.jsx      # Global Cmd/Ctrl+K fuzzy search modal
    │   ├── DailyCommissions.jsx    # 7-day rotating daily quests + gem claim
    │   ├── EditorSidebar.jsx       # Recursive VS Code-style folder/note tree + MiniGraph
    │   ├── EditorToolbar.jsx       # Formatting toolbar + FontPicker (11 fonts)
    │   ├── GraphView.jsx           # Full-screen 2D force-directed knowledge graph (/graph)
    │   ├── LevelUpModal.jsx        # Portal modal celebrating level-ups & gem awards
    │   ├── MiniGraph.jsx           # 1-hop neighborhood force graph inside EditorSidebar
    │   ├── PremiumLoader.jsx       # Full-screen splash loader while Clerk initializes
    │   ├── SessionNotesEditor.jsx  # Custom contentEditable WYSIWYG editor + Markdown export
    │   ├── SessionRewardCard.jsx   # Persistent reward summary card (imported, commented out in Dashboard)
    │   ├── SlashMenu.jsx           # TipTap slash-command portal menu
    │   ├── SubjectBreakdown.jsx    # Per-subject stats + Chart.js CDN donut
    │   ├── SyncUser.jsx            # Clerk -> Supabase `users` upsert on mount
    │   ├── TagInput.jsx            # Normalized #tag input with keyboard autocomplete
    │   └── XPRewardModal.jsx       # Session-complete modal (currently unused/unimported)
    ├── context/
    │   └── ThemeProvider.jsx       # ThemeContext (unused by consumers; see hooks/useTheme.js)
    ├── extensions/
    │   └── InternalLinkMark.js     # TipTap Mark extension for [[note]] internal links
    ├── hooks/
    │   ├── useAutosave.js          # Debounced (1200ms) + AbortController + retry autosave for NoteEditor
    │   ├── useCommandPalette.js    # Cmd+K listener, debounced search, recent searches in localStorage
    │   ├── useEditorConfig.js      # TipTap editor config + FontFamilyMark + CalloutExtension
    │   ├── useGraphData.js         # Memoized buildGraph() producing { nodes, edges }
    │   ├── useLevelUp.js           # Detects level increases via user_progress & awards user_gems
    │   ├── useSupabase.js          # Creates per-hook Supabase client with Clerk JWT
    │   ├── useTheme.js             # Standalone localStorage + .dark class hook (used by pages)
    │   └── useUserProgress.js      # Canonical XP, level, and streak formulas + optional user_progress sync
    ├── lib/
    │   ├── collectionTree.js       # Pure tree builders, ancestor path, descendant IDs, flatteners
    │   └── notesApi.js             # Shared Supabase helpers (createNote, createCollection, delete*)
    ├── pages/
    │   ├── Analytics.jsx           # Bento-grid behavioral analytics (Recharts + custom SVG/CSS)
    │   ├── CreateSession.jsx       # 4-step session + plan creator (Form -> Mode -> AI/Manual -> Done)
    │   ├── Dashboard.jsx           # Main learner hub & decision engine (5,373 lines)
    │   ├── Dashboard_backup.jsx    # Dead backup copy of Dashboard.jsx (5,373 lines)
    │   ├── FocusInsights.jsx       # Gamification hub: level, achievements, commissions, badge store
    │   ├── FocusMode.jsx           # Live free-focus timer + activity log + embedded WYSIWYG editor
    │   ├── Landing.jsx             # Public marketing page
    │   ├── Login.jsx               # Clerk <SignIn /> wrapper
    │   ├── NoteEditor.jsx          # Full TipTap knowledge editor (/notes/:id)
    │   ├── NotesPage.jsx           # Hierarchical file explorer & customizable cards (/notes)
    │   ├── Profile.jsx             # User stats, archetype, Clerk profile edit, account deletion
    │   ├── SessionDetail.jsx       # Per-session timer, plan step runner, notes (/session/:id)
    │   ├── Sessions.jsx            # Session library with search, filter, sort, inline notes
    │   └── Signup.jsx              # Clerk <SignUp /> wrapper
    ├── routes/
    │   └── AppRoutes.jsx           # Static route definitions + ProtectedRoute wrapper
    └── utils/
        └── searchUtils.js          # Zero-dep fuzzy scoring, highlight segments, search index builder
```

---

## 4. Routing Architecture

Routing is defined in `src/routes/AppRoutes.jsx` using React Router v7 (`BrowserRouter` in `src/main.jsx`). All routes are **statically imported** (no `React.lazy` or `Suspense`), producing a single 2.68 MB JS bundle.

| Path | Component | Access | Notes |
| :--- | :--- | :--- | :--- |
| `/` | `Landing` | Public | Marketing page |
| `/login` | `Login` | Public | Clerk `<SignIn fallbackRedirectUrl="/dashboard" />` |
| `/signup` | `Signup` | Public | Clerk `<SignUp fallbackRedirectUrl="/dashboard" />` |
| `/dashboard` | `Dashboard` | Protected | Clerk `<SignedIn>` / `<RedirectToSignIn />` |
| `/sessions` | `Sessions` | Protected | Session library |
| `/create-session` | `CreateSession` | Protected | Ignores `?plan=1` and `location.state.prefill` |
| `/session/:id` | `SessionDetail` | Protected | Individual session runner & plan walkthrough |
| `/focus` | `FocusMode` | Protected | Standalone free-focus timer |
| `/insights` | `FocusInsights` | Protected | Gamification, commissions, badge store |
| `/analytics` | `Analytics` | Protected | Behavioral bento analytics |
| `/profile` | `Profile` | Protected | Account settings, stats, delete account |
| `/notes` | `NotesPage` | Protected | Notes & folders explorer |
| `/notes/:id` | `NoteEditor` | Protected | TipTap note editor |
| `/graph` | `GraphView` | Protected | Full-screen knowledge graph |

No catch-all `*` / 404 route is defined.

---

## 5. State Management & Cross-Page Synchronization

FocusFlowZ uses **no global state library** (no Redux, Zustand, or React Query). State is managed locally inside each page via `useState` / `useMemo` / `useRef` and synchronized across pages in three ways:

1. **Direct Supabase Re-fetches on Mount**: Each page calls `useSupabase()` (which initializes a fresh `createClient()` per component mount!) and queries Supabase tables independently.
2. **Custom Window Events**:
   - `window.dispatchEvent(new CustomEvent('session:created', { detail: session }))` (fired by `FocusMode.jsx` and `CreateSession.jsx`; listened to by `Dashboard.jsx`, `Sessions.jsx`, `Analytics.jsx`, `Profile.jsx`).
   - `window.dispatchEvent(new CustomEvent('notes:updated'))` (fired by `SessionDetail.jsx` and `Sessions.jsx`, and `CreateSession.jsx`, though no active listener for `notes:updated` was found in `NotesPage.jsx` or `NoteEditor.jsx`).
   - `SessionDetail.jsx` also references `session:timerstarted`, `session:timerpaused`, `session:timerstopped`, and `session:stepcompleted` across its internal subcomponents.
3. **`localStorage` & `sessionStorage`**:
   - `theme`: `'light' | 'dark'` (read/written by both `ThemeProvider.jsx` and `useTheme.js`).
   - `dailyGoalMins`: Daily focus target in minutes (`Dashboard.jsx`).
   - `pf_${userId}___permanent_session_notes__` & `pf_${userId}___permanent_focus_notes__`: Cached UUIDs for the two auto-provisioned folders (`NotesPage.jsx`, `FocusMode.jsx`, `SessionDetail.jsx`).
   - `cp_recent_searches`: Recent queries in `CommandPalette` (`useCommandPalette.js`).
   - `lastRewardedSessionId` & `missedDayDismissed_${date}` in `sessionStorage` (`Dashboard.jsx`).

---

## 6. Data Flow: Session & Knowledge Loops

```mermaid
sequenceDiagram
    actor User
    participant Focus as FocusMode / CreateSession / SessionDetail
    participant Supa as Supabase Postgres
    participant Notes as NotesPage / NoteEditor / GraphView

    User->>Focus: Run timer / complete plan / write notes
    Focus->>Supa: INSERT/UPDATE sessions (notes, notes_html, ai_plan, completed)
    Focus->>Supa: INSERT focus_logs (session_id, duration, started_at, ended_at)
    opt Notes non-empty
        Focus->>Supa: INSERT/UPDATE user_notes (TipTap doc JSON, collection_id)
    end
    Focus-->>User: window.dispatchEvent('session:created')
    User->>Notes: Open /notes or /notes/:id
    Notes->>Supa: SELECT user_notes, note_collections
    User->>Notes: Type [[note]] -> insert InternalLinkMark
    Notes->>Supa: Debounced UPDATE user_notes (content, links[], word_count)
    User->>Notes: Open /graph
    Notes->>Supa: SELECT user_notes (id, title, subject, tags, links)
    Notes-->>User: Render 2D Force Graph (useGraphData)
```

---

## 7. Key Architectural Weaknesses

1. **Monolithic Page Files & Inline CSS**: `Dashboard.jsx` (5,373 lines), `FocusInsights.jsx` (3,418 lines), `NotesPage.jsx` (2,557 lines), `Profile.jsx` (2,554 lines), and `Analytics.jsx` (2,392 lines) each bundle styles, helper algorithms, multiple subcomponents, and page state into single files. A duplicate `Dashboard_backup.jsx` (5,373 lines) also sits in `src/pages/`.
2. **Logic Duplication Across Pages**:
   - XP/level/streak formulas exist in `src/hooks/useUserProgress.js` AND are re-implemented with slight variations in `Dashboard.jsx`, `FocusInsights.jsx`, `Analytics.jsx`, and `Profile.jsx`.
   - `FocusMode.jsx` embeds a full copy of a `contentEditable` WYSIWYG editor (~500 lines) instead of reusing `src/components/SessionNotesEditor.jsx`.
   - `NoteEditor.jsx` defines a local `buildGraph` function despite `src/hooks/useGraphData.js` existing.
   - `ThemeProvider.jsx` provides a React Context for theme, but every page imports the standalone `src/hooks/useTheme.js` hook (creating separate per-component React state synchronized only via `localStorage` and `document.documentElement.classList`).
3. **Per-Hook Supabase Client Instantiation**: `useSupabase.js` calls `createClient()` inside `useEffect` on every component mount with a static JWT header captured once at mount time—no singleton client, no automatic token refresh on long sessions (>60s Clerk JWT lifetime).
4. **No Server/Edge Proxy for AI Calls**: `CreateSession.jsx` and `NoteEditor.jsx` attempt unauthenticated browser `fetch()` calls directly to Anthropic's API.
5. **Zero Route Code-Splitting**: All 14 routes and heavy libraries (TipTap, Recharts, `react-force-graph-2d`, `d3-force`) are eagerly bundled into one 2.68 MB chunk.
