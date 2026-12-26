# FocusFlowZ

A client-side React study workspace combining focus session planning, live Pomodoro/stopwatch execution, behavioral study analytics, RPG-style gamification, and an interconnected TipTap knowledge base with a 2D force-directed graph.

---

## Project Overview

FocusFlowZ (branded in the UI as **FocusFlow AI**) is a single-page application built with React 19, Vite 8, Clerk authentication, and Supabase PostgreSQL. It brings together three core workflows for students and self-directed learners:

1. **Structured & Free-Form Focus Sessions**: Plan study sessions with step checklists, launch per-session timers or a distraction-free Free Focus Mode, and log focus intervals.
2. **Behavioral Intelligence & Gamification**: Compute streaks, XP, levels (1–50), daily goals, fatigue warnings, consistency/burnout scores, rotating Daily Commissions, and a FocusGem Badge Store.
3. **Knowledge Hive (Notes + Graph)**: Author rich TipTap documents in nested folders, link notes with `[[wikilinks]]`, inspect backlinks, search via a `Cmd/Ctrl+K` command palette, and explore connections in a 2D knowledge graph.

---

## Problem Statement

Learners typically split their workflow across separate timer apps, habit trackers, and note-taking tools—losing context between *when* they studied, *how* consistently they focused, and *what* knowledge they captured. FocusFlowZ unifies session execution, habit analytics, and cross-linked notes on a shared data layer so every focus block feeds directly into long-term progress tracking and an organized personal knowledge graph.

---

## Core Features

| Area | Capabilities | Status |
| :--- | :--- | :--- |
| **Authentication & Sync** | Clerk Sign-In / Sign-Up, protected routing, automatic Clerk-to-Supabase `users` upsert | Implemented |
| **Intelligent Dashboard** | Daily progress strip, XP streak bar, next-action engine, fatigue detection, missed-day recovery, weekly/donut/heatmap charts | Implemented |
| **Session Management** | Session library (search, filter, sort, complete toggle, inline notes), manual plan creation, session detail timer & step tracker | Implemented (`Duplicate` prefill & `?plan=1` query wiring incomplete) |
| **Free Focus Mode** | Stopwatch & countdown timers (presets + custom), `Space` pause/resume, activity log checklist, rich notes synced to `user_notes` | Implemented |
| **Behavioral Analytics** | Monthly/weekly Recharts visualizations, time-of-day bars, consistency/discipline/burnout scores, forecasts, narrative summary | Implemented |
| **Gamification Economy** | Shared XP/level formulas, 18+ achievements, 7-day Daily Commissions (`increment_gems` RPC), Level-Up modal, FocusGem Badge Store | Implemented (`DailyCommissions` RPC/RLS unverified in repo) |
| **Knowledge Engine** | TipTap editor (tables, checklists, callouts, 11 inline fonts, slash menu, block actions), nested folders, customizable 3D-tilt cards, `[[wikilinks]]`, backlinks, `Cmd/Ctrl+K` palette, 2D Knowledge Graph | Implemented (block IDs & related-notes spec in `prompt.md` not yet built) |
| **AI Study Plans & AI Writing** | Anthropic Claude (`claude-sonnet-4-20250514`) plan builder & `/ai-continue` slash command | **Incomplete** (direct browser `fetch()` without API key or server proxy) |

See [docs/FEATURE_INVENTORY.md](docs/FEATURE_INVENTORY.md) for the complete 34-feature audit.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React `19.2.4`, React Router `7.13.2`, Vite `8.0.1`, Tailwind CSS `4.2.2` (`@tailwindcss/vite`), Lucide React `1.7.0` |
| **Authentication** | Clerk (`@clerk/clerk-react` `5.61.4`) |
| **Database / API** | Supabase (`@supabase/supabase-js` `2.100.1` via Clerk `"supabase"` JWT template) |
| **Rich Text Editor** | TipTap `3.21.0` (`@tiptap/react`, `@tiptap/starter-kit`, table, task-list/item, link, highlight, text-align, placeholder, character-count, custom `InternalLinkMark` & `FontFamilyMark`) + custom `contentEditable` `SessionNotesEditor` |
| **Visualization** | Recharts `3.8.1`, `react-force-graph-2d` `1.29.1`, Chart.js `4.4.1` (loaded via CDN in `SubjectBreakdown.jsx`) |
| **Tooling** | ESLint `9.39.4`, `eslint-plugin-react-hooks` `7.0.1`, `eslint-plugin-react-refresh` `0.5.2` |

> **Note**: `package.json` also lists `framer-motion`, `clsx`, `tailwind-merge`, `lowlight`, `@tiptap/extension-code-block-lowlight`, `@tiptap/extension-history`, and `@tiptap/extension-typography`, which currently have zero imports in `src/`. See [docs/TECH_STACK.md](docs/TECH_STACK.md).

---

## Architecture Overview

FocusFlowZ has **no backend server** in this repository. Protected pages initialize a Supabase client via `useSupabase()`, which exchanges the active Clerk session for a `"supabase"` JWT and issues PostgREST queries/RPC calls directly from the browser. Cross-page updates use Supabase re-fetches and browser `CustomEvent`s (`session:created`, `notes:updated`).

For detailed architecture, routing, state management, and Mermaid diagrams, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## Project Structure

```text
FocusFlowZ-main-production/
├── docs/                           # Technical audit, architecture, security & roadmap docs
├── public/                         # Static SVGs (favicon.svg, icons.svg)
├── src/
│   ├── assets/                     # Static assets
│   ├── components/
│   │   ├── app/                    # AppNavbar, DailyProgressStrip
│   │   ├── landing/                # Landing Navbar
│   │   └── *.jsx                   # BadgeStore, CommandPalette, DailyCommissions, GraphView, TipTap UI, modals
│   ├── context/                    # ThemeProvider.jsx
│   ├── extensions/                 # InternalLinkMark.js (TipTap [[wikilink]] mark)
│   ├── hooks/                      # useSupabase, useAutosave, useUserProgress, useLevelUp, useGraphData, etc.
│   ├── lib/                        # collectionTree.js, notesApi.js
│   ├── pages/                      # 13 route pages (+ Dashboard_backup.jsx)
│   ├── routes/                     # AppRoutes.jsx
│   ├── utils/                      # searchUtils.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── eslint.config.js
├── index.html
├── package.json
├── prompt.md                       # Knowledge Engine engineering specification
└── vite.config.js
```

---

## Prerequisites

- **Node.js** (LTS 18+ or 20+ recommended for Vite 8 and ESLint 9)
- **npm**
- A **Clerk** application configured with a `"supabase"` JWT template
- A **Supabase** project with the required schema, RLS policies, and `increment_gems` RPC

---

## Local Setup Instructions

1. **Clone the repository and checkout `development`**:
   ```bash
   git clone https://github.com/RehanIslam09/FocusFlowZ-main-production.git
   cd FocusFlowZ-main-production
   git checkout development
   ```
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Configure environment variables** (see below) in a local `.env` file (gitignored).
4. **Start the development server**:
   ```bash
   npm run dev
   ```

---

## Environment Variable Configuration

Create a `.env` file in the repository root with the following variable names (never commit `.env` to Git):

| Variable Name | Required | Used In | Description |
| :--- | :---: | :--- | :--- |
| `VITE_CLERK_PUBLISHABLE_KEY` | Yes | `src/main.jsx` | Clerk publishable key for `<ClerkProvider>` |
| `VITE_SUPABASE_URL` | Yes | `src/hooks/useSupabase.js` | Supabase project API URL |
| `VITE_SUPABASE_ANON_KEY` | Yes | `src/hooks/useSupabase.js` | Supabase anonymous/public key |

---

## Development, Build & Lint Commands

| Command | Script | Purpose | Current Status (2026-12-26) |
| :--- | :--- | :--- | :--- |
| `npm run dev` | `vite` | Start local Vite HMR dev server | Configured |
| `npm run preview` | `vite preview` | Preview production `dist/` locally | Configured |
| `npm run build` | `vite build` | Build production bundle into `dist/` | **Passes** (`2.24s`, `2,683.80 kB` single JS chunk) |
| `npm run lint` | `eslint .` | Run ESLint across JS/JSX files | **Fails** (`111` problems: `93` errors, `18` warnings) |

---

## Database and Authentication Setup

This repository does not currently contain SQL migration files. Based on client queries across `src/`, your Supabase project must provide:

- **Clerk Integration**: A Clerk JWT template named `"supabase"` whose `sub` claim maps to `user_id` (`text`) across tables, paired with strict RLS policies on every table.
- **Tables**: `users`, `sessions`, `focus_logs`, `user_notes`, `note_collections`, `user_progress`, `user_gems`, `user_badges`, and `commission_completions`.
- **RPC Function**: `increment_gems(p_user_id, p_amount)` called by `DailyCommissions.jsx`.

See [docs/DATABASE_AND_INTEGRATIONS.md](docs/DATABASE_AND_INTEGRATIONS.md) for every discovered column and relationship.

---

## Current Development Status

- **Production build (`vite build`) succeeds**, while **ESLint (`eslint .`) currently fails** with 93 errors and 18 warnings.
- **No automated test suite** or CI/CD workflows exist in the repository yet.
- **No deployment configuration** (`vercel.json`, `netlify.toml`, `Dockerfile`) is present in the repository.

---

## Known Limitations

- **Broken AI Integrations**: `CreateSession.jsx` and `NoteEditor.jsx` send unauthenticated browser requests directly to `https://api.anthropic.com/v1/messages` without a backend proxy or API key.
- **Mobile Navigation Gap**: `AppNavbar.jsx` hides navigation links below `640px` without a mobile menu drawer.
- **Stale JWT Risk**: `useSupabase.js` captures the Clerk JWT once on mount instead of refreshing per request.
- **Incomplete Account Deletion**: `Profile.jsx` deletes rows from `focus_logs`, `sessions`, and `users` only, leaving data in 6 other user-scoped tables.
- **Client-Side Economy Writes**: Badge purchases and level-up gem awards are computed and written from the browser.
- **Large Bundle Size**: Eager route imports produce a 2.68 MB single JS chunk.

See [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md) and [docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md) for full details.

---

## Documentation

| Document | Description |
| :--- | :--- |
| [docs/PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md) | Product vision, problem statement, target users, and capabilities |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Directory structure, routing, state management, data flow, and Mermaid diagrams |
| [docs/FEATURE_INVENTORY.md](docs/FEATURE_INVENTORY.md) | Evidence-based audit of 34 features with implementation status |
| [docs/TECH_STACK.md](docs/TECH_STACK.md) | Verified dependency inventory, unused packages, and bundle analysis |
| [docs/DATABASE_AND_INTEGRATIONS.md](docs/DATABASE_AND_INTEGRATIONS.md) | Clerk auth flow, 9 discovered Supabase tables, RPC, CDNs, and env vars |
| [docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md) | Auth boundaries, RLS/economy risks, XSS findings, and `npm audit` report |
| [docs/CODE_QUALITY_AUDIT.md](docs/CODE_QUALITY_AUDIT.md) | ESLint breakdown, duplication, performance, accessibility, and responsiveness |
| [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md) | Confirmed defects, incomplete features, and reproduction steps |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Prioritized P0–P3 engineering backlog (`FFZ-001`–`FFZ-020`) and next 5 tasks |
| [docs/ENGINEERING_LOG.md](docs/ENGINEERING_LOG.md) | Audit timestamp, commit examined, commands run, and open questions |
| [docs/FAANG.md](docs/FAANG.md) | Staff/FAANG-level product and engineering differentiation blueprint |

---

## Contribution Workflow

1. Branch off `development` (never commit or push directly to `main`).
2. Keep changes focused and verify `npm run lint` and `npm run build` before committing.
3. Open a pull request targeting `development` referencing the relevant roadmap task ID (e.g., `FFZ-001`).

---

## License

No `LICENSE` file is present in this repository, and `package.json` marks the package `"private": true`. All rights remain reserved by the repository owner unless a license is added.
