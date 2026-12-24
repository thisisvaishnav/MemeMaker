# MemeMaker — PRD & Agent Lookup Map

> **Read this file first.** It is the single entry point for understanding MemeMaker without reading the
> whole codebase. Section 9 (Code Map) and Section 10 (Invariants) are the parts that save the most time.
> If this document and the code disagree, **the code wins** — then update this file.

| Field | Value |
|---|---|
| Product | MemeMaker — free, browser-based meme creator |
| Live site | https://realmememaker.com |
| Version | 1.x (pre-monetisation) |
| Doc status | Current as of 2026-12-01 |
| Source of truth | This repo. Related docs: `README.md`, `DESIGN.md` (design tokens), `DEPLOYMENT.md` (DNS runbook), `docs/testing/performance-optimization.tdd.md` (TDD evidence) |
| Scale | 35 files under `src/`, 10 test files, 104 tests (verified `npm test`) |

---

## 1. Problem & Positioning

Meme creation on the web is dominated by sites that gate the basic action: forced sign-up, server-side
render queues, watermarks, and heavy editors. Meme formats have a shelf life measured in hours, so any
friction costs the user the joke.

**MemeMaker's promise: "Make the meme before it gets old."**

The product delivers this through four non-negotiable principles:

1. **Zero-friction entry** — no account, no e-mail, no modal wall. Land → pick/upload → type → download.
2. **Client-side rendering** — all image processing happens in the browser via HTML5 Canvas. No upload
   of user photos, no server render step, no latency.
3. **Free and unmarked** — no paywall, no watermark by default, full-resolution export.
4. **Template-aware text** — each meme template declares its own text zones (top/bottom, or three or
   four semantic slots like *Distracted Boyfriend*), so captions land where the template expects them.

### Non-goals (deliberately out of scope today)

- Hosting/rendering memes server-side, or generating share pages for individual memes.
- A community feed, likes, or comments on memes.
- A real AI caption/generation service (the "MemeMaker AI" banner is presentational — see §10.6).
- Native apps; the product is a responsive web app only.

---

## 2. Target Users

| Persona | Need | Success signal |
|---|---|---|
| **Casual group-chat user** (primary) | Turn a photo or template into a meme in under 60s on a phone | Reaches `/edit`, exports a PNG, shares via OS share sheet |
| **Social/community manager** | Clean, unwatermarked, correctly captioned memes for brand channels | Repeat sessions; exports at full resolution |
| **Developer / power user** | Precise control: drag, resize, rotate, multiple text layers, fonts | Uses extra layers + transform handles, no support request |
| **Site owner / admin** | Fix or add templates without deploying code | Uses `/admin/templates`, saves layout, sees it live for all users |

---

## 3. Core User Journeys

Each journey is written as **steps → done when**. IDs are stable for referencing in issues and tests.

### J1 — Template → meme → download (the golden path)
1. User lands on `/`.
2. Chooses one of the 20 floating template cards, or a card in "🔥 Trending Memes".
3. Client persists the chosen template (`localStorage` + IndexedDB) and navigates to `/edit?template=<id>`.
4. Editor loads the bundled or catalog image, persists the resolved URL, and renders the declared text boxes as draggable overlays. A late catalog response or earlier image decode cannot replace a newer selection.
5. User types captions in the default Text tab; Style contains font size/watermark options and Media contains template selection/upload. Switching tabs preserves the editing state and selecting media returns to Text.
6. Once the selected image is decoded, **Generate** becomes available. Clicking it composes and exports the PNG immediately; the user can then download or share it. A failed image load shows an error instead of exporting the previous canvas.

**Done when:** a PNG matching the on-screen composition is saved, with no watermark when the watermark
checkbox is off. *(This is the journey the whole test suite protects.)*

### J2 — Upload your own image from the homepage
1. Drag any image anywhere on `/`, or click "Upload your image".
2. Client validates type (png/jpg/jpeg/webp/gif) and reads it as a data URL.
3. Image is saved as a **custom template** (IndexedDB + localStorage) and as the pending editor image.
4. App navigates to `/edit?custom=<id>`; the editor opens with the user's image and generic top/bottom text boxes.

**Done when:** the uploaded image appears in the editor and the composition exports correctly. GIFs are
accepted but export as a single static frame.

### J3 — Browse and filter templates
1. User opens `/templates`.
2. Filters by category tab (All / My Templates / Trending / Newest / Reactions) and/or searches by
   name, alias, or numeric id.
3. Custom (user-uploaded) templates appear as highlighted cards with delete and edit affordances.

**Done when:** filtering and search narrow the grid without a page reload, and `My Templates` shows only
the user's own uploads.

### J4 — Direct upload from the templates directory
Same validation and storage as J2, initiated from the `/templates` upload zone, then straight into the editor.

### J5 — Optional account
1. User clicks Sign In in the header pill; Clerk opens its sign-in modal (or navigates to `/sign-in`).
2. On success the header swaps to Clerk's `UserButton` (avatar, manage account, sign out).
3. Signed-in uploads are attributed to the Clerk `userId` so `My Templates` can be scoped to that user on the device.

**Done when:** the header reflects auth state without a reload and custom templates are filtered by
`userId`. Accounts are optional at every step — **no feature may require sign-in.**

### J6 — Admin edits template text-zone geometry
1. Admin signs in at `/admin/login` (Supabase e-mail/password, must exist in `public.admin_users`).
2. `/admin/templates` loads the studio: template list + canvas with draggable/resizable/rotatable boxes.
3. Admin adjusts positions, widths, font sizes, rotation, fonts; picks a font for all boxes.
4. Admin saves → `templates.boxes` upserted in Supabase (and mirrored to `localStorage` if the DB is unavailable).

**Done when:** a fresh editor session on any device fetches the new geometry and renders captions there.

### J7 — Deep link into the editor
`/edit?template=harold` (alias), `/edit?template=20` (numeric id), `/edit?template=<unknown>`
(falls back to template 1), `/edit?custom=<id>`, and `/edit?upload=1` (opens the file picker).

**Done when:** every form resolves to a valid editor state; the query string is stripped afterwards via
`history.replaceState`.

### J8 — Search-engine arrival
A visitor lands on a marketing/legal page (`/about`, `/contact`, `/privacy`, `/terms`) or the homepage's
FAQ/guide sections, then converts into J1.

---

## 4. Functional Requirements

Priorities: **P0** = must never break, **P1** = expected, **P2** = nice to have.

### 4.1 Homepage (`/`)
| ID | Requirement | Priority |
|---|---|---|
| FR-1.1 | Render 20 template cards in a scatter layout on `lg+`; columns on smaller screens | P1 |
| FR-1.2 | Scatter positions/sizes/rotations are generated once and cached (`mememaker_landing_layout_v2`) so returning users see the same arrangement | P1 |
| FR-1.3 | Clicking a card persists the template and navigates to `/edit?template=<id>` | P0 |
| FR-1.4 | Whole-page drag & drop accepts images; drop target shows a dragging state; invalid files show an inline error in `#upload-status` | P1 |
| FR-1.5 | File input accepts `png, jpeg, jpg, webp, gif`; type checked by MIME **and** extension fallback | P0 |
| FR-1.6 | Trending grid shows 20 cards whose template ids are shuffled once and cached | P2 |
| FR-1.7 | Content sections: hero, Trending, "Why MemeMaker?", FAQ (with `FAQPage` JSON-LD), long-form SEO guide | P1 |

### 4.2 Templates directory (`/templates`)
| ID | Requirement | Priority |
|---|---|---|
| FR-2.1 | Masonry grid of the 20 CDN templates with hover overlays | P1 |
| FR-2.2 | Category tabs filter the grid client-side; tab state uses `role=tab`/`aria-selected` | P1 |
| FR-2.3 | Search filters by id, title, or alias (case-insensitive, trimmed, empty = all) | P1 |
| FR-2.4 | Custom templates section: loads from `imageStore`, newest first, with delete (confirm) + edit | P1 |
| FR-2.5 | "Usage count" badges are **decorative random numbers**, not real analytics | P2 |
| FR-2.6 | Any user-supplied string inserted into DOM HTML is escaped (`escapeHtml`, `CSS.escape`, `encodeURIComponent`) and image `src` must match an allowed protocol | P0 |

### 4.3 Editor (`/edit` → `src/components/MemeMaker.tsx`)
| ID | Requirement | Priority |
|---|---|---|
| FR-3.1 | Canvas renders the image at `clamp(1000, natural width, 1600)` px logic width, preserving aspect ratio | P0 |
| FR-3.2 | Template text zones come from the DB (`templates.boxes`) with a static fallback (`TEMPLATE_BOXES`) | P0 |
| FR-3.3 | Text zones support typing, per-zone colour, drag, rotate (±4° snap to 0/90/180/270), width resize, font resize | P0 |
| FR-3.4 | Extra text layers can be added ("Bold White" classic and "Slim Black"); both are draggable/resizable/rotatable | P1 |
| FR-3.5 | Global font size slider (20–100 px) and global text colour apply to classic text | P1 |
| FR-3.6 | Classic text is uppercased on canvas; slimming style keeps the user's casing | P1 |
| FR-3.7 | Multi-line text: explicit `\n` breaks, plus word-wrap when a `maxWidthRatio`/custom width exists | P1 |
| FR-3.8 | **Generate** is enabled only when the current image is decoded; it synchronously produces a PNG of that image and the composed text, then restores the preview. Load or export errors are shown inline | P0 |
| FR-3.9 | Download saves `mememaker-meme.png`; Share uses Web Share API with file, else copies text to clipboard | P1 |
| FR-3.10 | Optional watermark renders "MemeMaker" bottom-left on the exported canvas only | P1 |
| FR-3.11 | Upload inside the editor enforces MIME allow-list and a 20 MB cap | P0 |
| FR-3.12 | Template picker in the editor (20 thumbnails + search) swaps the base image and resets zone overrides | P1 |
| FR-3.13 | State survives navigation: pending image/template restored from storage on mount | P1 |
| FR-3.14 | Pointer handling is rAF-throttled and uses pointer capture so touch drag doesn't scroll the page | P1 |
| FR-3.15 | Unknown numeric or alias links use the first bundled template unless the active catalog resolves them; catalog image URLs and titles restore on reload; late selection or image loads are ignored | P0 |
| FR-3.16 | Unified Text/Style/Media control panel, keyboard-operable tabs, persistent Generate/Download/Share footer, and primary yellow controls (no blue hover outline over the image) | P1 |

### 4.4 Auth (header + modal)
| ID | Requirement | Priority |
|---|---|---|
| FR-4.1 | Accounts are handled by **Clerk** (`@clerk/astro`, `clerkMiddleware()` in `src/middleware.ts`); the Supabase SDK must stay out of first paint on public pages | P0 |
| FR-4.2 | Sign-in surfaces: header `<SignInButton mode="modal">` plus the `/sign-in` and `/sign-up` pages. Enabled providers (Google, GitHub, magic link, password) are configured in the Clerk dashboard, not in this repo | P1 |
| FR-4.3 | The current user id comes from Clerk's `$authStore`, imported dynamically on `/` and `/templates`; uploads carry that id | P1 |
| FR-4.4 | A signed-in header renders Clerk's `<UserButton>` (avatar, profile, sign out); `Footer.astro` opens the same Clerk UI through `$clerkStore` | P1 |
| FR-4.5 | Accounts stay optional: every journey works signed-out and a Clerk failure must not block the editor | P0 |

### 4.5 Admin (`/admin/login`, `/admin/templates`)
| ID | Requirement | Priority |
|---|---|---|
| FR-5.1 | `admin_users` membership check after password sign-in; first-ever admin may bootstrap when the table is empty | P1 |
| FR-5.2 | Studio lists all templates (active + inactive) | P1 |
| FR-5.3 | Studio edits box `x/y/rotation/maxWidthRatio/fontSizeRatio/fontSize/fontFamily/label` with handles | P1 |
| FR-5.4 | Save upserts to Supabase and invalidates the template cache; on failure it persists locally and tells the admin | P1 |
| FR-5.5 | Create template: name, slug, image upload to the `template-images` bucket (data-URL fallback) | P2 |
| FR-5.6 | Server guard on `/admin/templates` validates the `mm-auth-token` cookie with Supabase, then checks `admin_users` membership: no/invalid token → `/admin/login`, valid non-admin → `/admin/login?denied=1` | P0 |

### 4.6 Static & marketing pages
`/about`, `/contact`, `/privacy`, `/terms`, `/404`, `/500` use `Layout.astro`. `/admin` redirects to
`/admin/templates`. `/sitemap.xml` is generated **by hand** from a fixed route list in
`src/pages/sitemap.xml.ts` (Astro's sitemap integration also runs — see §10.8).

---

## 5. Information Architecture & Routes

```
/                       Landing + scatter gallery + upload + Trending + FAQ + SEO guide
/templates              Directory: tabs, search, CDN grid, custom templates, upload
/edit                   Editor island (MemeMaker, client:load) — all deep links land here
/admin                  Redirect shim → /admin/templates
/admin/login            AdminLogin island (client:only)
/admin/templates        AdminStudio island (client:only), prerender=false
/sign-in /sign-up       Clerk-hosted auth pages
/about /contact         Marketing / trust pages
/privacy /terms         Legal
/404 /500               Styled error pages
/sitemap.xml            Hand-built sitemap
```

---

## 6. Data Model

### 6.1 Supabase (project_ref `xmlcrgqhyxzmxwzuyaum`)

**`public.templates`**
| Column | Type | Notes |
|---|---|---|
| `id` | serial PK | 1–20 are seeded; new ones continue the sequence |
| `slug` | text unique | e.g. `distracted-boyfriend` |
| `name` | text | display title |
| `image_url` | text | `/templates/cdn/<id>.webp` for seeded rows |
| `boxes` | jsonb | array of `TemplateTextBox` (see §10.4) |
| `is_active` | bool | public read policy only exposes `true` |
| `display_order` | int | ascending sort |
| `created_at` / `updated_at` | timestamptz | |

**`public.admin_users`** — `id uuid PK → auth.users(id)`, `email text unique`. Membership = admin.

**`public.custom_templates`** — `id text PK`, `user_id uuid → auth.users(id)`, `name`, `image_url`, `created_at`.
Exists as a migration but the shipped UI keeps custom templates **client-side**; this table is for future
sync. Its `user_id` was modelled on Supabase Auth, so a Clerk-based sync needs a schema change (text id).

**Storage** — bucket `template-images` (public read, admin-only insert).

**RLS**: public `select` on active templates; insert/update/delete only for `auth.uid() in (select id from
admin_users)`; `admin_users` readable only by its own row; custom templates scoped to `auth.uid() = user_id`.

Migrations live in `supabase/migrations/` and are applied through the Supabase MCP / SQL editor — there is
no migration runner in the repo.

### 6.2 Browser storage (all keys, all layers)

| Key | Layer | Purpose |
|---|---|---|
| `pending-meme-image` | localStorage → sessionStorage → IDB `images` | the image the editor is about to open |
| `pending-template-url` | same | the chosen `/templates/cdn/<id>.webp` |
| `mememaker_custom_templates` | localStorage mirror of IDB `custom_templates` | user uploads |
| `mememaker_template_overrides` | localStorage | admin/offline edits merged over DB templates |
| `mememaker_db_templates_cache` | sessionStorage + in-memory | 5-minute template list cache |
| `mememaker_landing_layout_v2` | localStorage | deterministic scatter layout |
| `mememaker_trending_templates` | localStorage | shuffled trending ids |
| `sb-<ref>-auth-token` | localStorage (Supabase) | **admin** sign-in session only — end-user sessions belong to Clerk |
| `__session`, `__clerk_db_jwt` (dev) | Clerk-managed cookies | end-user session used by `clerkMiddleware()` and `$authStore` |
| `mm-auth-token` | cookie (`Path=/`, `SameSite=Lax`) | admin access-token mirror read by the `/admin` server guard; cleared on sign-out |

**IndexedDB**: database `meme-image-store` v2, stores `images` (key/value) and `custom_templates`
(keyPath `id`, indexes `userId`, `createdAt`).

---

## 7. Architecture

```
Astro 7 (output: 'server', @astrojs/vercel adapter)  ──▶  Vercel  ──▶  realmememaker.com
│
├─ src/middleware.ts — clerkMiddleware() wraps every request
├─ .astro page shells (HTML first, minimal JS)
│    └─ <script> blocks import from src/lib/* (runs in browser, bundled by Vite)
├─ React 19 islands
│    ├─ MemeMaker.tsx         client:load      (editor)
│    ├─ AdminLogin.tsx        client:only      (admin gate)
│    └─ AdminStudio.tsx       client:only      (admin studio)
├─ src/lib/*  shared TS modules (isomorphic; guard `typeof window`)
├─ Clerk — end-user accounts (modal, /sign-in, /sign-up), `$authStore` on the client
├─ Supabase (templates, admin_users, storage, admin email/password) — anon key only, RLS protected
└─ Vercel Analytics + Speed Insights; optional GA4 when PUBLIC_GA_ID is set
```

**Runtime boundaries to respect**
- The app renders on demand (`output: 'server'` on the Vercel function). `/admin/*` additionally sets
  `prerender = false`; every other page is server-rendered per request, so keep per-request work cheap.
- Never import `@supabase/supabase-js` into a page/component path that runs on first paint; import it
  dynamically (that is why the landing page keeps a small JS payload). Clerk's `$authStore` is likewise
  loaded with `await import("@clerk/astro/client")`, never at module top level.
- `src/lib/supabase.ts` falls back to `https://placeholder.supabase.co`; every consumer must be
  placeholder-safe (tests and local dev rely on this).
- `src/lib/*` is imported by both `.astro` `<script>` blocks and Vitest (jsdom). No DOM-only globals at
  module top level.

**Caching layers (in order of lookup)**
1. in-memory `templateCache` (5 min TTL)
2. `sessionStorage` `mememaker_db_templates_cache`
3. Supabase `select` with a 5 s timeout race
4. `FALLBACK_TEMPLATES` (static 20 built from `TEMPLATE_BOXES`) — guarantees the editor always works offline

---

## 8. Non-Functional Requirements

| Area | Requirement |
|---|---|
| Performance | Landing JS must not include the Supabase SDK. Client build budget ~1.7 MB total (already reduced 45% from 3.14 MB). Vendor chunking (`react-vendor`, `supabase-vendor`) is configured in `astro.config.mjs` — don't undo it. |
| Perf | Editor interactions must stay at 60 fps: pointer math is rAF-throttled; the canvas is only reallocated when dimensions change; the decoded image is cached in `loadedImageRef`. |
| Perf | Fonts: only `@fontsource/inter` + `jetbrains-mono` latin subsets are imported; meme fonts load non-blocking from Google Fonts (preload + `media="print"` swap). |
| Privacy | Uploaded images never leave the device unless the user explicitly saves to cloud. No analytics library receives image data. |
| Security | Strict CSP, HSTS (2 y, preload), `X-Frame-Options: DENY`, `nosniff`, restrictive `Permissions-Policy` — all in `vercel.json`. Any new third-party origin (fonts, CDN, analytics) **must** be added to the CSP or it will be silently blocked. |
| Security | All admin writes are gated by RLS, not by client checks. |
| Accessibility | Image loading and errors announce via status/alert; Generate is disabled until ready. Editor tabs expose roles, selected state, keyboard arrows/Home/End and visible focus; download/share are disabled until a PNG is generated. Drag handles are real buttons with `title`; inputs have labels; tabs use `role=tab`; `prefers-reduced-motion` disables card tilt. |
| SEO | Canonical URLs, OG/Twitter tags, `WebApplication` JSON-LD, `FAQPage` JSON-LD, `robots`+sitemap. |
| i18n | Out of scope; English only. |
| Browser support | Evergreen Chromium/Firefox/Safari; graceful degradation when IndexedDB is unavailable (localStorage fallback) or `navigator.share` is missing. |

---

## 9. Code Map — start here, don't read everything

### 9.1 Fast lookup table

| I need to… | Open | Key exports / hooks |
|---|---|---|
| Change the editor UI or canvas drawing | `src/components/MemeMaker.tsx` (1842 L) + `src/components/MemeMaker.css` | default `MemeMaker`, `TEMPLATE_NAMES`, `TEMPLATE_ALIAS_MAP`, re-exports of `templateBoxes` helpers |
| Change a template's default text zones (static fallback) | `src/lib/templateBoxes.ts` | `TEMPLATE_BOXES`, `DEFAULT_BOXES`, `getTemplateBoxes`, `AVAILABLE_MEME_FONTS`, `isPlainBoxStyle`, `calculateHandlePlacement`, `calculateClampedCoordinate`, `calculateEffectiveFontSize` |
| Change DB fetch/save/cache of templates | `src/lib/templatesDb.ts` | `fetchTemplates`, `fetchAllAdminTemplates`, `saveTemplate`, `createTemplate`, `uploadTemplateImage`, `clearTemplateCache`, `FALLBACK_TEMPLATES`, type `DbTemplate` |
| Change client image/template persistence | `src/lib/imageStore.ts` | `saveImage/loadImage/clearImage`, `saveTemplateUrl/loadTemplateUrl/clearTemplateUrl`, `saveCustomTemplate/getCustomTemplates/getCustomTemplateById/deleteCustomTemplate`, type `CustomTemplate` |
| Change landing scatter / trending order | `src/lib/templateCache.ts` | `getLandingTemplatesLayout`, `getTrendingTemplates`, type `LandingCardLayout` |
| Supabase OAuth helpers (**legacy** — no UI imports them after the Clerk migration) | `src/lib/authUtils.ts` | `getOAuthRedirectUrl`, `parseOAuthUrlParams`, `getOAuthErrorMessage`, `hasActiveSupabaseSession` |
| Avatar helpers (**legacy** — the UI uses Clerk's `UserButton`) | `src/lib/avatar.ts` | `generateAvatarUrl`, `getUserAvatarUrl` |
| Change admin gate | `src/lib/adminAuth.ts` | `adminSignIn`, `adminSignOut`, `getAdminSession`, `syncAdminSessionCookie`, type `AdminUser` |
| Change the cookie the server guard reads | `src/lib/sessionCookie.ts` | `AUTH_COOKIE_NAME`, `readAuthToken`, `serializeAuthCookie`, `serializeClearAuthCookie`, `writeAuthCookie`, `clearAuthCookie` |
| Supabase client config | `src/lib/supabase.ts` | `supabase` (anon key, PKCE, `detectSessionInUrl`) |
| Search matching | `src/lib/templateSearch.ts` | `matchesTemplateSearch(id, query, names, aliasMap)` |
| List slicing | `src/lib/pagination.ts` | `paginateItems(items, page, pageSize)` |
| Admin studio (template editor) | `src/components/admin/AdminStudio.tsx` (1114 L) | default `AdminStudio` |
| Admin login form | `src/components/admin/AdminLogin.tsx` | default `AdminLogin` |
| Homepage markup + inline scripts | `src/pages/index.astro` (780 L) | scatter cards, drop zone, trending, FAQ + JSON-LD, SEO guide |
| Templates directory | `src/pages/templates.astro` (466 L) | tabs, search, custom cards, upload |
| Global shell, SEO meta | `src/layouts/Layout.astro` | props: `title`, `description`, `image`, `showHeader`, `showFooter`, `canonical` |
| Header / auth UI | `src/components/Header.astro`, `src/pages/sign-in.astro`, `src/pages/sign-up.astro`, `src/components/Footer.astro` | Clerk `<Show>`, `<SignInButton mode="modal">`, `<UserButton>`, `$clerkStore` |
| Clerk wiring | `src/middleware.ts`, `astro.config.mjs` | `clerkMiddleware()`, `clerk()` integration, `output: 'server'` |
| Design tokens | `src/styles/global.css` (`@theme`) and `DESIGN.md` | `--color-primary #f4ff39`, `--color-canvas-soft #0a0a0c`, etc. |
| Security headers & caching | `vercel.json` | CSP (incl. Clerk origins, §10.10), HSTS, immutable asset caching |
| Enforce docs sync | `scripts/check-docs-sync.sh`, `.github/workflows/docs-sync.yml` | fails a PR that changes a watched file (`src/`, `tests/`, `vercel.json`, `astro.config.mjs`, `package.json`, `.env.example`, `supabase/migrations/`) without `PRD.md` |

### 9.2 What the "god nodes" are
`MemeMaker.tsx` is the only large component and owns: editor state (~25 `useState`), canvas drawing,
pointer transforms, template search/picker, generate/download/share, and the admin inline save. **If a
change touches editing behaviour, it goes here.** `AdminStudio.tsx` is a parallel implementation of the
same transform math for admins — when you change box math in one, check the other and the shared helpers
in `templateBoxes.ts`.

### 9.3 Rendering pipeline (must-keep contract)
1. `drawMeme(includeLayers=false)` paints **image + watermark only** during editing; text is a DOM overlay
   (hardware-accelerated, crisp at any zoom).
2. `generateMeme()` requires a decoded current image, calls `drawMeme(true)` → synchronously exports
   `canvas.toDataURL("image/png")` → stores in `generated` → calls `drawMeme(false)` to restore the preview.
   Only the download hint is delayed; failed cross-origin loads are not retried without CORS.
3. Because text is drawn only into the export, **anything visible on screen but not drawn in
   `drawMeme(true)` will be missing from the PNG** — this is the most common regression class here.

---

## 10. Invariants, Traps & Known Gaps

### 10.1 Editor geometry invariants (asserted by tests)
- Coordinates are **normalised 0–1** relative to the canvas, never pixels, for positions (`x`, `y`).
- Drag clamps to `[0.02, 0.98]` via `calculateClampedCoordinate` (rounded to 2 decimals).
- Rotation snaps to 0/90/180/270 within ±4°, wraps modulo 360.
- Font sizes: `calculateEffectiveFontSize` multiplies `baseFontSize (52) × fontSizeRatio × scaleFactor`;
  never multiply `box.fontSize` again (the double-scale bug is regression-tested).
- Handle placement: with text present the handle sits **outside** the text box (below for `y ≤ 0.16`,
  above otherwise); only empty text renders it centred as a guide.
- Export font size = display font size × (canvas width / display width). Ratio to image width must be
  identical across viewports (regression-tested for 500 px and 1000 px canvases).

### 10.2 Admin route guard (cookie-based)
supabase-js keeps its session in `localStorage`, which the server cannot read. The browser therefore mirrors
the access token into the first-party cookie `mm-auth-token` (`src/lib/sessionCookie.ts`): `adminSignIn`
writes it on success (via `syncAdminSessionCookie`), and `adminSignOut` clears it. The header is Clerk-only
now, so nothing refreshes the mirror in the background — an expired cookie costs one bounce through
`/admin/login`, which rewrites it (no loop).

`src/pages/admin/templates.astro` (`prerender = false`) then:
1. reads the token from the `Cookie` header (`readAuthToken`, which shape-checks for a 3-part JWT);
2. verifies it with Supabase (`auth.getUser(token)`) using a client scoped to that bearer token;
3. queries `admin_users` **as that user**, so RLS (`auth.uid() = id`) is the authority;
4. redirects to `/admin/login` (no/invalid token) or `/admin/login?denied=1` (valid token, not an admin).

When Supabase env vars are missing/placeholder the guard is skipped so local dev and tests work.
`AdminLogin` only auto-redirects back into the studio when it can write the cookie, and shows "no admin
privileges" instead of looping when `?denied=1` is present.

**The guard is a shell gate, not the write protection.** RLS on `templates`/`admin_users`/storage is what
actually stops unauthorised writes; keep it that way. Never widen the cookie to carry more than the
token, and never trust a cookie value without calling Supabase.

### 10.3 Storage is intentionally dual-write
`saveImage` writes localStorage **and** sessionStorage **and** IndexedDB; reads check localStorage →
sessionStorage → IndexedDB. The order is deliberate (sync-fast first). Quota errors must clear the stale
key and continue — see the quota test. `getCustomTemplates` treats IndexedDB as authoritative and **must
not revive stale localStorage entries** after deletion (regression-tested).

### 10.4 `TemplateTextBox` shape
```ts
{ id, label, placeholder, x, y,                      // required
  textAlign?, maxWidthRatio?, fontSizeRatio?, fontSize?,
  rotation?, fontFamily?, isPlain?, color? }
```
`boxes` jsonb in Supabase and `TEMPLATE_BOXES` in TS must stay shape-compatible; the admin studio and the
editor both read it. `isPlain` (or an Inter font family) switches to slim black text with no heavy stroke.

### 10.5 Template identity is by numeric id
1–20 are fixed (`/templates/cdn/<id>.webp`). `TEMPLATE_ALIAS_MAP` maps friendly slugs → ids and is
regression-tested (`doge` → 8, `harold` → 20). New templates start at 21+; never renumber existing ones
or saved links and cached layouts break. Only IDs 1–20 have a bundled CDN path; other IDs resolve through the catalog. Persist the resolved image URL, not a guessed file path.

### 10.6 Presentational / unfinished surfaces
- **"Private" and "Create Anonymously" checkboxes** in the editor store state but have no effect — there is
  no backend upload path yet. Don't claim they work; wire them or remove them if asked.
- **"MemeMaker AI" banner** is static marketing copy; there is no AI integration.
- **Usage counts** on `/templates` are random numbers generated per page load.
- **`custom_templates` table** and `uploadTemplateImage` exist, but the shipped upload flow stays local.
- `src/components/ui/` (shadcn) does not exist despite `README.md`/`components.json` mentioning it; there is
  no `src/lib/utils.ts`. Don't import from `@/components/ui/*` without adding the files.

### 10.7 Docs status
- `README.md` and `DESIGN.md` were reconciled with this document and the code on 2026-12-01 (on top of the
  Clerk migration): storage keys, PNG-only export, no shadcn/ui, accurate font catalogue, Clerk auth, no AI
  captioning, and the `216.198.79.1` GoDaddy `A` record. **Keep them in sync when behaviour changes.**
- `src/lib/authUtils.ts` (Supabase OAuth helpers) and `src/lib/avatar.ts` are **legacy**: no UI imports them
  after the Clerk migration, but their tests still run. Delete or re-home them deliberately.
- `AGENTS.md` and `DEPLOYMENT.md` also list `216.198.79.1` as the root `A` record; the `www` CNAME is
  project-specific (`ba09899e1eb8f243.vercel-dns-017.com.`) — confirm it in Vercel → Settings → Domains.
- `wrangler.json` (Cloudflare assets) coexists with the Vercel adapter but is not part of the deploy path.

### 10.8 Sitemap duplication
`@astrojs/sitemap` is registered **and** `/sitemap.xml` is hand-built in `src/pages/sitemap.xml.ts`
(7 routes, no trailing `www`). Adding a page means updating both, or the generated route and the manual
one disagree.

### 10.9 Environment variables
`.env.example` is the reference. Supabase: `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`.
Clerk: `PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, plus the optional
`PUBLIC_CLERK_SIGN_IN_URL` / `PUBLIC_CLERK_SIGN_UP_URL`. `PUBLIC_GA_ID` is optional (GA only injects when
set). Placeholder values must keep working — that is how tests and a fresh clone run. Never commit real
keys; never derive Supabase or Clerk config from request headers.

### 10.10 Clerk and the CSP
`vercel.json` used to ship the pre-Clerk Content-Security-Policy, which blocked Clerk in production while
sign-in looked fine locally (`astro dev` sends no CSP — the header only exists on Vercel). The header now
allowlists what [Clerk's CSP guide](https://clerk.com/docs/security/clerk-csp) requires:

| Directive | Now allowlists | Why it is needed |
|---|---|---|
| `script-src` | `https://challenges.cloudflare.com`, `https://*.clerk.accounts.dev`, `https://clerk.realmememaker.com`, `https://*.protect.clerk.com` (on top of self/GA/Speed Insights) | `clerk.browser.js` is fetched from the FAPI host; bot protection loads from Cloudflare |
| `connect-src` | both FAPI origins, `https://*.protect.clerk.com:*` (the port matters), `https://clerk-telemetry.com`, `https://*.clerk-telemetry.com` | FAPI calls, session refresh, telemetry |
| `frame-src` | `'self' https://challenges.cloudflare.com` | bot-protection CAPTCHA iframe (previously fell back to `default-src 'self'`) |
| `worker-src` | `'self' blob:` | Clerk blob workers (previously fell back to `default-src 'self'`) |
| `img-src` | unchanged — `https:` already covers `https://img.clerk.com` | avatars |
| `style-src` | unchanged — `'unsafe-inline'` was already present | Clerk runtime CSS-in-JS |

**Trap — do not assume this is complete for production.** The FAPI host is not in this repo; it is encoded
in `PUBLIC_CLERK_PUBLISHABLE_KEY`. A `pk_test_` key points at `<slug>.clerk.accounts.dev`, which the
wildcard covers; a `pk_live_` production instance serves from its own custom FAPI domain, and only
`clerk.realmememaker.com` is allowlisted for that case. If production sign-in still fails, open DevTools →
Console, read the blocked URL, and add that **exact** origin to `script-src` and `connect-src` here. The
zero-CSP-churn alternative is a Clerk proxy (`proxyUrl` plus a `clerk.realmememaker.com` CNAME) so the
script and API calls become same-origin.

---

## 11. Quality Gates

```bash
npm test          # vitest, jsdom + fake-indexeddb — 104 tests / 10 files, must stay green
npm run build     # astro build + type check, must be clean
astro dev --background   # local dev; manage with astro dev stop|status|logs
graphify update .        # refresh the knowledge graph after code changes
BASE_REF=main bash scripts/check-docs-sync.sh   # CI gate: watched change without PRD.md fails the PR
```

Test → responsibility map:

| Test file | Guards |
|---|---|
| `tests/templateBoxes.test.ts` | box geometry, clamping, handle placement, font scaling, rotation snapping, per-viewport parity |
| `tests/memeMaker.test.ts` | 20 template names, alias map bounds, uppercase-on-canvas rule |
| `tests/editorSelection.test.ts` | mounted editor: unknown links, actual database URL persistence and restoration, latest selection and image decode win; loading/error export gating, immediate PNG, cached image restoration; editor tab state, pinned export controls and keyboard navigation |
| `tests/templatesDb` (via `adminTemplates.test.ts`) | fallbacks, fetch, admin save preserving rotation/width/font ratio, font catalogue, deterministic invalid-credentials mock |
| `tests/performanceTdd.test.ts` | cache + invalidation, sessionStorage persistence, search, pagination, lazy session detection |
| `tests/imageStore.test.ts` | dual-write storage, quota recovery, custom template CRUD + userId filter, no stale revival |
| `tests/auth.test.ts` | legacy Supabase OAuth helpers (redirect cleaning, query/hash parsing, error messages) + admin session cookie read/serialize/round-trip/reject |
| `tests/avatar.test.ts` | legacy avatar helpers: deterministic avatars, metadata precedence, null safety |
| `tests/templateCache.test.ts` | layout bounds, persistence, corruption recovery |
| `tests/sitemap.test.ts` | every canonical route present in the sitemap |

**Rules for changes:** a bug fix ships with a regression test in the matching file; a new editor behaviour
ships with a pure-function test in `templateBoxes.ts` rather than a DOM test. Keep the suite fast (currently
~2 s of tests; jsdom setup dominates).

---

## 12. Roadmap & Open Questions

**Next (P1, ordered)**
1. Token-refresh handling for the admin cookie on a cold `/admin/templates` load (today an expired cookie
   bounces through `/admin/login`, which refreshes it — one extra hop, no loop).
2. Decide the fate of "Private"/"Anonymously" and the AI banner: implement or remove (§10.6).
3. Persist custom templates to `public.custom_templates` for cross-device sync (the table and RLS exist).
4. Consolidate sitemap generation to a single source (§10.8).
**Done:** Unified editor tabs (#12) and theme-aligned template selection highlights (#2). Editor template handoff and out-of-order image-load regressions (#16) are covered by mounted-component tests. Clerk origins plus `frame-src`/`worker-src` are allowlisted in the CSP, so sign-in works in
production (§10.10).

**Candidate (P2)**
- More templates (>20) with an admin workflow for image upload and slug assignment.
- JPEG/WebP export options and resolution picker.
- Per-template SEO landing pages (`/meme-templates/<slug>`) for organic acquisition.
- Optional sticker/emoji layer.

**Open questions**
- Should template geometry be editable by non-admins (per-device overrides) or stay admin-only?
- Monetisation stance: ads, sponsorships, or nothing? This affects the "100% free, no watermark" promise.
- Do we need share links (server-stored memes) or is download-only enough?

---

## 13. Glossary

- **Box / text zone** — a labelled, positioned text slot declared per template.
- **Layer** — a free-floating extra text element not tied to a template box.
- **Classic / Bold White** — Impact-style uppercase white text with a dark shadow.
- **Slim Black** — modern sans-serif black caption without heavy outline.
- **Fallback templates** — the static 20-template list used when Supabase is unreachable or unconfigured.
- **Placeholder Supabase** — client pointed at `https://placeholder.supabase.co`, used by tests/local dev.

---

## 14. How an Agent Should Work in This Repo

1. Read this file, especially §9 (map) and §11 (gates). Only open source files the map points to.
2. For anything touching editing geometry, open `src/lib/templateBoxes.ts` first — most logic is there and
   is already unit-tested.
3. Make the smallest change; never renumber template ids, never remove the fallback path, never import the
   Supabase SDK eagerly.
4. Run `npm test` and `npm run build`; if code files changed, run `graphify update .`.
5. **Update the docs in the same change — this is a gate, not a nicety.** `AGENTS.md` → *Docs Sync* holds
   the full change → document map; in practice:
   - `PRD.md`: the affected §3 journey, §4 `FR` row (append a new ID, never renumber), §5 route, §6 data or
     storage key, §9.1 code-map row, §10 invariant/gap, §11 test map and counts, §12 roadmap.
   - `README.md`: project tree, tech stack, UI surface, storage keys, commands.
   - `DESIGN.md`: component tree, tokens, and the auth / export / guard descriptions.
   - `.env.example` for a new environment variable; `AGENTS.md` for a new command, dependency or DNS change.
   Edit only the sections your change invalidates. If you deliberately leave something stale, say which file
   and why in your final message.

   **CI enforces this step.** `.github/workflows/docs-sync.yml` runs `scripts/check-docs-sync.sh` on every
   pull request: if a watched file changed and `PRD.md` did not, the `docs-sync` check fails and the PR
   cannot merge. Watched = `src/`, `tests/`, `vercel.json`, `astro.config.mjs`, `package.json`,
   `.env.example`, `supabase/migrations/` — the files this document quotes as fact. Run it locally with
   `BASE_REF=main bash scripts/check-docs-sync.sh`. It confirms `PRD.md` changed, not that the edit is
   accurate; that is what review is for.
6. Before finishing, re-read the sections you touched and confirm every statement still matches the code.
