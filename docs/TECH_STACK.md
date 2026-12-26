# FocusFlowZ — Technology Stack Analysis

## 1. Dependency Inventory & Actual Usage

All versions below are verified against `package.json` and direct `src/` import scans.

### Core Runtime & Framework

| Package | Declared Version | Purpose | Actual Usage in `src/` | Status / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `react` / `react-dom` | `^19.2.4` | UI rendering & portals | Used across all 48 source files (`createPortal` used in `SlashMenu`, `XPRewardModal`, `LevelUpModal`, `Profile`, `NotesPage`). | Active. React 19 strict hook lint rules (`react-hooks/set-state-in-effect`, `react-hooks/purity`, `react-hooks/static-components`) currently trigger ESLint errors in existing code. |
| `react-router-dom` | `^7.13.2` | Client-side routing | `BrowserRouter` in `src/main.jsx`; `Routes`/`Route` in `src/routes/AppRoutes.jsx`; `Link`, `useNavigate`, `useParams`, `useLocation` across pages/navbars. | Active. Static imports only (no lazy routes). |
| `vite` | `^8.0.1` (installed `8.0.3`) | Dev server & bundler | `vite.config.js`, `package.json` scripts (`dev`, `build`, `preview`). | Active. |
| `@vitejs/plugin-react` | `^6.0.1` | React JSX transform & Fast Refresh | `vite.config.js`. | Active. |

### Authentication & Backend-as-a-Service

| Package | Declared Version | Purpose | Actual Usage in `src/` | Status / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `@clerk/clerk-react` | `^5.61.4` | Auth, user management, JWT minting | `ClerkProvider`, `useAuth`, `useUser`, `useClerk`, `SignedIn`, `SignedOut`, `RedirectToSignIn`, `SignIn`, `SignUp`, `UserButton` across `main.jsx`, `AppRoutes.jsx`, `useSupabase.js`, `SyncUser.jsx`, navbars, and pages. | Active. Also flagged by `npm audit` (via `@clerk/clerk-react` and transitive `@clerk/shared`). |
| `@supabase/supabase-js` | `^2.100.1` | PostgreSQL REST/RPC client | Imported in `src/hooks/useSupabase.js`. | Active, but instantiated per component mount rather than shared singleton. |

### Rich Text Editing (TipTap v3)

| Package | Declared Version | Purpose | Actual Usage in `src/` | Status / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `@tiptap/react` | `^3.21.0` | React binding for TipTap | `useEditor` (`useEditorConfig.js`), `EditorContent` (`NoteEditor.jsx`), `BubbleMenu` (`@tiptap/react/menus` in `NoteEditor.jsx`). | Active. |
| `@tiptap/starter-kit` | `^3.21.0` | Base ProseMirror schema & commands | `useEditorConfig.js`. | Active. |
| `@tiptap/extension-character-count` | `^3.21.0` | Live word & char counters | `useEditorConfig.js`. | Active. |
| `@tiptap/extension-highlight` | `^3.21.0` | Text highlight mark | `useEditorConfig.js` (configured with `multicolor: true`). | Active (not exposed in toolbar/bubble buttons). |
| `@tiptap/extension-link` | `^3.21.0` | External hyperlink mark | `useEditorConfig.js` (`openOnClick: false, autolink: true`). | Active. |
| `@tiptap/extension-placeholder` | `^3.21.0` | Empty block placeholder | `useEditorConfig.js`. | Active. |
| `@tiptap/extension-table` (+ `-cell`, `-header`, `-row`) | `^3.21.0` | Table block support | `useEditorConfig.js`, inserted via `EditorToolbar.jsx` and `SlashMenu.jsx`. | Active. |
| `@tiptap/extension-task-list` / `-task-item` | `^3.21.0` | Nested checklists | `useEditorConfig.js`, `EditorToolbar.jsx`, `SlashMenu.jsx`. | Active. |
| `@tiptap/extension-text-align` | `^3.21.0` | Paragraph/heading alignment | `useEditorConfig.js`, `EditorToolbar.jsx`. | Active. |
| `@tiptap/extension-bubble-menu` | `^3.21.0` | Bubble menu extension | **0 direct imports** (NoteEditor imports `BubbleMenu` from `@tiptap/react/menus`). | Redundant or indirect dependency. |
| `@tiptap/extension-code-block-lowlight` + `lowlight` | `^3.21.0` / `^3.3.0` | Syntax-highlighted TipTap code blocks | **0 imports** anywhere in `src/`. | **Unused dependency** (`StarterKit` default `codeBlock` is used instead; `SessionNotesEditor` loads `highlight.js` from CDN). |
| `@tiptap/extension-history` | `^3.21.0` | Undo/redo history | **0 imports** anywhere in `src/` (already included in `StarterKit`). | **Unused dependency**. |
| `@tiptap/extension-typography` | `^3.21.0` | Smart quotes / typographic transforms | **0 imports** anywhere in `src/`. | **Unused dependency**. |

### Data Visualization & Graph Rendering

| Package | Declared Version | Purpose | Actual Usage in `src/` | Status / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `recharts` | `^3.8.1` | React SVG charts | `Dashboard.jsx` (weekly `BarChart`, focus-type `PieChart`), `Analytics.jsx` (`AreaChart`, `BarChart`, `PieChart`). | Active. |
| `react-force-graph-2d` | `^1.29.1` | HTML5 Canvas 2D force-directed graph | `GraphView.jsx` (`/graph` full view), `MiniGraph.jsx` (editor sidebar). | Active. Major contributor to main bundle size. |
| `chart.js` | `^4.5.1` | Canvas chart library | **0 ES imports** in `src/`. Instead, `SubjectBreakdown.jsx` injects a `<script>` tag to load `Chart.js 4.4.1` from `cdnjs.cloudflare.com` and uses `window.Chart`. | **Dependency mismatch / CDN workaround**. |

### Styling, Animation & Icons

| Package | Declared Version | Purpose | Actual Usage in `src/` | Status / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `tailwindcss` + `@tailwindcss/vite` | `^4.2.2` | Utility-first CSS framework | Loaded via `vite.config.js` and `src/index.css`; utility classes used only in `Login.jsx`, `Signup.jsx`, and `Navbar.jsx` (`w-8 h-8`). | **Minimal usage**: 99%+ of styling is written as raw template-string `<style>{CSS}</style>` blocks inside components/pages. |
| `lucide-react` | `^1.7.0` | Icon set | Imported in 28 files across `src/`. | Active. |
| `framer-motion` | `^12.38.0` | React animation library | **0 imports** anywhere in `src/`. Animations use pure CSS `@keyframes` and `IntersectionObserver`. | **Unused dependency**. |
| `clsx` | `^2.1.1` | Conditional class helper | **0 imports** anywhere in `src/`. | **Unused dependency**. |
| `tailwind-merge` | `^3.5.0` | Tailwind class deduplication | **0 imports** anywhere in `src/`. | **Unused dependency**. |

---

## 2. Tooling & DevDependencies

| Package | Declared Version | Purpose | Notes |
| :--- | :--- | :--- | :--- |
| `eslint` | `^9.39.4` | Linting | Configured in `eslint.config.js` using flat config (`@eslint/js`, `eslint-plugin-react-hooks` `7.0.1`, `eslint-plugin-react-refresh` `0.5.2`). |
| `@types/react` / `@types/react-dom` | `^19.2.14` / `^19.2.3` | IDE type hints | Project is pure JavaScript/JSX (`.js`, `.jsx`); no `tsconfig.json` exists. |
| `globals` | `^17.4.0` | Browser globals for ESLint | Used in `eslint.config.js`. |

---

## 3. Maintenance, Compatibility & Bundle Concerns

1. **8 Unused Runtime Dependencies in `package.json`**: `framer-motion`, `clsx`, `tailwind-merge`, `lowlight`, `@tiptap/extension-code-block-lowlight`, `@tiptap/extension-history`, `@tiptap/extension-typography`, and direct `chart.js` (bypassed by CDN) add install weight and audit surface without providing active functionality.
2. **External CDN Runtime Dependencies**:
   - `SubjectBreakdown.jsx` loads `Chart.js 4.4.1` via `<script dangerouslySetInnerHTML>` from `cdnjs.cloudflare.com`.
   - `SessionNotesEditor.jsx` loads `highlight.js 11.9.0` JS + CSS from `cdnjs.cloudflare.com`.
   - Nearly every page embeds `@import url('https://fonts.googleapis.com/...')` inside component `<style>` tags, causing repeated stylesheet requests as users navigate between routes.
3. **Single Monolithic Production Chunk**: `npm run build` outputs one `dist/assets/index-*.js` bundle of **2,683.80 kB (748.89 kB gzipped)** because `AppRoutes.jsx` eagerly imports all 14 routes (including `react-force-graph-2d`, `recharts`, and TipTap).
4. **Security Advisory Backlog (`npm audit`)**: Running `npm audit` against `package-lock.json` reports **25 vulnerabilities (1 low, 3 moderate, 18 high, 3 critical)** across packages including `@clerk/clerk-react`, `@clerk/shared`, `@tiptap/core`, `prosemirror-view`, `react-router`, `vite`, `postcss`, `ws`, and `zod`.
5. **Dual Styling Paradigms**: Tailwind v4 is installed and configured, yet components inject tens of kilobytes of inline `<style>` tags with overlapping `:root` / `.dark` CSS custom properties (`--gold` vs `--amber` vs `--accent`), risking CSS specificity collisions and global style bleed across routes.
