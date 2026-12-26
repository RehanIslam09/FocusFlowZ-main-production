# FocusFlowZ — Project Overview

## 1. Product Vision

**FocusFlowZ** (branded in-app as **FocusFlow AI** and on the loading screen as **Focus Study**) is a client-side React single-page application that combines **study session planning**, **focused time tracking**, **behavioral study analytics**, **RPG-style gamification**, and an **interconnected knowledge-base notes system** into a single workspace.

The application aims to replace fragmented student workflows—using a separate Pomodoro timer, spreadsheet/calendar tracker, and note-taking tool—with one cohesive environment where planned study blocks, timed focus sessions, session notes, and long-term knowledge graphs reinforce each other.

---

## 2. Problem Statement

Students and self-directed learners frequently struggle with:

1. **Disjointed study tooling**: Timers, session logs, study plans, and notes live in separate apps without shared context.
2. **Lack of feedback loops**: Raw hours studied do not show *when* a learner focuses best, whether completion rates are dropping, or whether session lengths are drifting toward fatigue.
3. **Low retention of session notes**: Notes jotted down during a study block are often buried inside a single session record rather than organized into a reusable, cross-linked knowledge base.
4. **Motivation decay**: Without tangible daily goals, streaks, and progression milestones, solo study habits break easily.

FocusFlowZ addresses these gaps by pairing session management (`sessions` + `focus_logs`) with algorithmic habit intelligence, a gamified progression economy (XP, levels, streaks, daily commissions, FocusGems, and a badge store), and a TipTap-powered Knowledge Engine (`user_notes` + `note_collections` + `[[wikilinks]]` + 2D force-directed graph).

---

## 3. Target Users

Based on the copy, terminology, and workflows implemented across the UI (`src/pages/Landing.jsx`, `src/pages/CreateSession.jsx`, `src/pages/Dashboard.jsx`, `src/pages/NotesPage.jsx`, `src/pages/FocusInsights.jsx`):

- **University & high-school students** preparing for exams or managing coursework across multiple subjects.
- **Self-directed / lifelong learners** studying technical or academic topics (default graph palettes map keywords such as `math`, `physics`, `code`, `history`, `design`, `business`, `language`, `music`, `health`, `personal`).
- **Deep-work practitioners** who want structured session plans, live stopwatch/countdown timers, and post-session behavioral analytics.

---

## 4. Core Value Proposition

| Pillar | What FocusFlowZ Provides | Primary Evidence |
| :--- | :--- | :--- |
| **Structured Focus Execution** | Plan sessions with steps, durations, and difficulty levels, or launch an ad-hoc Free Focus timer (stopwatch/countdown) with activity logs and rich notes. | `src/pages/CreateSession.jsx`, `src/pages/SessionDetail.jsx`, `src/pages/FocusMode.jsx` |
| **Algorithmic Behavioral Intelligence** | Client-side O(n) heuristics compute "Next Action" suggestions, fatigue alerts, missed-day recovery prompts, streak risk warnings, best study day/time-of-day, consistency/discipline/burnout scores, and forecasts. | `src/pages/Dashboard.jsx`, `src/pages/Analytics.jsx` |
| **Gamified Habit Loop** | Shared XP engine (`useUserProgress`), 50-level progression curve, streak tracking, 7-day rotating Daily Commissions, FocusGems currency, 18+ achievements, and an equippable Badge Store. | `src/hooks/useUserProgress.js`, `src/hooks/useLevelUp.js`, `src/components/DailyCommissions.jsx`, `src/components/BadgeStore.jsx`, `src/pages/FocusInsights.jsx` |
| **Knowledge Hive (Notes + Graph)** | Rich TipTap block editor with `/`-commands, inline font marks, `[[wikilinks]]`, backlinks ("Referenced by"), infinite-depth nested folders, customizable 3D-tilt cards, `Cmd/Ctrl+K` command palette, and interactive 2D knowledge graph. | `src/pages/NotesPage.jsx`, `src/pages/NoteEditor.jsx`, `src/extensions/InternalLinkMark.js`, `src/components/GraphView.jsx`, `src/components/CommandPalette.jsx` |

---

## 5. Current Product Capabilities

### Implemented & Functional (Frontend + Supabase Persistence)
- **Authentication & User Sync**: Clerk-based Sign In (`/login`), Sign Up (`/signup`), route protection (`ProtectedRoute` in `src/routes/AppRoutes.jsx`), and automatic Clerk-to-Supabase user upsert (`src/components/SyncUser.jsx`).
- **Editorial Landing Page (`/`)**: Custom scroll-revealed landing page with light/dark theme toggle (`src/pages/Landing.jsx`, `src/components/landing/Navbar.jsx`).
- **Intelligent Dashboard (`/dashboard`)**: Daily progress strip, XP streak bar, smart insight rotation, next-action recommendations, fatigue alerts, missed-day recovery, weekly bar chart, focus-type donut, 12-week heatmap, and recent sessions.
- **Sessions Management (`/sessions`, `/session/:id`, `/create-session`)**: Create, view, filter, sort, edit, duplicate (navigation only—see Known Issues), toggle completion, run per-session timers and step checklists, and auto-save rich session notes that mirror into `user_notes`.
- **Free Focus Mode (`/focus`)**: Dedicated distraction-free workspace with stopwatch/countdown timer (presets + custom minutes), `Space` keyboard shortcut, activity log checklist, embedded WYSIWYG notes editor, and multi-table save (`sessions`, `focus_logs`, `user_notes`).
- **Analytics & Insights (`/analytics`, `/insights`)**: Recharts visualizations (weekly/monthly trends, focus-type donut, day-of-week bars), time-of-day distribution, 14–16 week heatmaps, performance/discipline/burnout scores, achievements, Daily Commissions, Badge Store, and Chart.js-powered Subject Breakdown.
- **Notes & Knowledge Graph (`/notes`, `/notes/:id`, `/graph`)**: Hierarchical folders (`note_collections` with `parent_id`), permanent auto-created folders (`Session Notes`, `Focus Notes`), grid/list views, per-card style customization (`card_style`), TipTap editor with `[[wikilinks]]`, backlinks, `Cmd/Ctrl+K` fuzzy search palette, and full-screen/mini `react-force-graph-2d` visualizations.
- **Profile & Account Management (`/profile`)**: Study archetype derivation, lifetime heatmap, achievement showcase overlay, Clerk display-name editing, theme toggle, sign-out, and account deletion flow.

### Partially Implemented / Broken / Absent
- **AI Plan Generation & AI "Continue Writing"**: `CreateSession.jsx` (`callAI`) and `NoteEditor.jsx` (`handleAIContinue`) call `https://api.anthropic.com/v1/messages` directly from browser `fetch()` without an API key, required Anthropic headers, or a backend proxy—meaning AI generation fails at runtime in the browser.
- **Documentation vs. Reality Gaps**: `prompt.md` describes an unfinished specification for block IDs on top-level TipTap nodes, `linkUtils.js`, and "Related notes" suggestions on `NotesPage` cards—none of these exist in the current `src/` implementation.

---

## 6. Product Boundaries

- **Client-Only Architecture**: FocusFlowZ has **no backend server** (no Express/Node API, no Next.js API routes, and no Supabase Edge Functions directory in the repo). All database reads/writes execute directly from the browser via `@supabase/supabase-js` authenticated by a Clerk JWT (`template: "supabase"`).
- **Single-User Workspace**: There are no collaborative, sharing, team, or public-publishing features; every query is scoped to a single authenticated Clerk user (enforced via `user_id` filters and assumed Supabase Row-Level Security policies).
- **No Native Mobile / Offline Sync**: There is no PWA service worker, offline queue, or React Native client; local storage is limited to theme preference, daily goal minutes, permanent folder ID caches, and recent command-palette searches.
- **No Automated Test Suite**: There are currently zero unit, integration, or end-to-end tests in the repository.
