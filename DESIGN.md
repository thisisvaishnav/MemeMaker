---
version: 2.0.0
name: MemeMaker Design System & Architecture Specification
description: The complete design language, visual token system, UI component hierarchy, and canvas rendering architecture for MemeMaker — an ultra-fast, zero-friction meme creation platform built with Astro 7, React 19, Tailwind CSS v4, IndexedDB, Clerk, and Supabase.

colors:
  # Primary Brand & Accent
  primary: "#f4ff39"
  on-primary: "#0a0a0a"
  primary-hover: "#e5f224"
  accent-secondary: "#ff2d95"
  
  # Text & Ink
  ink: "#f5f5f5"
  body: "#b8b8b8"
  mute: "#7d7d85"
  
  # Hairlines & Dividers
  hairline: "rgba(255, 255, 255, 0.10)"
  hairline-strong: "rgba(255, 255, 255, 0.24)"
  border-subtle: "#3b3b3b"
  border-control: "#4a4a4a"
  
  # Dark Canvas Surfaces
  canvas: "#131316"
  canvas-soft: "#0a0a0c"
  canvas-soft-2: "#1c1c21"
  surface-panel: "#1b1b1b"
  surface-card: "#202020"
  surface-editor: "#292929"
  surface-input: "#202020"
  
  # Semantic & Status
  success: "#3ddc97"
  error: "#ff5470"
  error-soft: "#401821"
  error-deep: "#ff8fa3"
  warning: "#ffb020"
  warning-soft: "#402a0c"
  warning-deep: "#ffcf70"
  link: "#4fa8ff"
  link-deep: "#8fc6ff"
  link-bg-soft: "#1a2c4d"
  
  # Accent Color Scale
  cyan: "#50e3c2"
  cyan-soft: "#0f3d34"
  cyan-deep: "#7dffdf"
  violet: "#a855f7"
  violet-soft: "#2a1b4d"
  violet-deep: "#d8b4fe"
  highlight-pink: "#ff2d95"
  highlight-magenta: "#ff5cad"

  # Mesh Gradient Stops
  gradient-develop-start: "#007cf0"
  gradient-develop-end: "#00dfd8"
  gradient-preview-start: "#7928ca"
  gradient-preview-end: "#ff0080"
  gradient-ship-start: "#ff4d4d"
  gradient-ship-end: "#f9cb28"

typography:
  display-xl:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "36px"
    fontWeight: "700"
    lineHeight: "1.05"
    letterSpacing: "-0.05em"
  display-lg:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "28px"
    fontWeight: "600"
    lineHeight: "1.15"
    letterSpacing: "-0.04em"
  display-md:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "20px"
    fontWeight: "600"
    lineHeight: "1.25"
    letterSpacing: "-0.04em"
  body-lg:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "16px"
    fontWeight: "400"
    lineHeight: "1.5"
    letterSpacing: "0px"
  body-md:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "14px"
    fontWeight: "400"
    lineHeight: "1.4"
    letterSpacing: "-0.01em"
  body-sm:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "12px"
    fontWeight: "400"
    lineHeight: "1.3"
    letterSpacing: "-0.01em"
  caption:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "11px"
    fontWeight: "400"
    lineHeight: "1.2"
  caption-mono:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Monaco, monospace"
    fontSize: "10px"
    fontWeight: "500"
    lineHeight: "1.2"
    letterSpacing: "0.18em"
    textTransform: "uppercase"
  meme-display:
    fontFamily: "Impact, 'Arial Black', sans-serif"
    fontWeight: "900"
    letterSpacing: "0.02em"
    textTransform: "uppercase"

rounded:
  none: "0px"
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "12px"
  xl: "16px"
  2xl: "24px"
  3xl: "32px"
  pill-sm: "64px"
  pill: "100px"
  full: "9999px"

spacing:
  xxs: "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "40px"
  3xl: "48px"
  4xl: "64px"
  5xl: "96px"
  section: "192px"

elevations:
  level-1: "inset 0 0 0 1px #ffffff14"
  level-2: "0px 1px 1px #00000040, 0px 2px 8px #00000040, inset 0 0 0 1px #ffffff14"
  level-3: "0px 2px 4px #00000040, 0px 8px 16px -8px #00000059, inset 0 0 0 1px #ffffff14"
  level-4: "0px 2px 4px #00000040, 0px 8px 24px -4px #00000066, inset 0 0 0 1px #ffffff14"
  level-5: "0px 1px 1px #00000040, 0px 8px 24px -4px #00000073, 0px 24px 48px -8px #00000080, inset 0 0 0 1px #ffffff14"
  glow-primary: "0 0 0 2px #f4ff39, 0 0 24px 4px rgba(244, 255, 57, 0.55)"

components:
  header-pill:
    backgroundColor: "rgba(27, 27, 27, 0.95)"
    backdropBlur: "24px"
    borderColor: "rgba(255, 255, 255, 0.10)"
    height: "56px"
    rounded: "{rounded.pill}"
    padding: "0 16px"
  upload-drop-zone:
    backgroundColor: "rgba(0, 0, 0, 0.80)"
    backdropBlur: "20px"
    borderColor: "rgba(255, 255, 255, 0.10)"
    rounded: "{rounded.3xl}"
    padding: "24px 28px"
    shadow: "0 24px 80px rgba(0, 0, 0, 0.70)"
  template-scatter-card:
    backgroundColor: "#202020"
    borderColor: "rgba(255, 255, 255, 0.15)"
    rounded: "{rounded.2xl}"
    shadow: "0 20px 50px rgba(0, 0, 0, 0.65)"
  canvas-viewport:
    backgroundColor: "#101010"
    borderColor: "#444444"
    minHeight: "300px"
  editor-control-panel:
    backgroundColor: "#292929"
    borderColor: "#444444"
    padding: "12px"
  btn-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.pill}"
    height: "40px"
  btn-secondary:
    backgroundColor: "#ededed"
    textColor: "#000000"
    rounded: "{rounded.pill}"
  auth-modal-card:
    backgroundColor: "{colors.canvas}"
    borderColor: "rgba(255, 255, 255, 0.10)"
    rounded: "{rounded.2xl}"
    padding: "24px"
    shadow: "{elevations.level-5}"
---

# MemeMaker — Design & Architecture Specification

MemeMaker is an ultra-fast, browser-native meme creation platform engineered for culture speed, zero friction, and high-fidelity rendering. The core ethos is **"Make the meme before it gets old"** — delivering immediate creation capability with zero forced signups, zero watermarks by default, zero server-side rendering bottlenecks, and direct client-side export capabilities.

---

## 1. UX Principles & Interaction Architecture

```
   ┌────────────────────────────────────────────────────────┐
   │                     LANDING PAGE                       │
   │  • Floating 20-template scatter gallery (interactive)  │
   │  • Deterministic cached layout (no reshuffling)        │
   │  • Centered drag & drop dropzone / file picker         │
   │  • Instant IndexedDB handoff (zero server latency)     │
   └───────────┬────────────────────────────────────────────┘
               │
               ▼
   ┌────────────────────────────────────────────────────────┐
   │                  TEMPLATES DIRECTORY                   │
   │  • Search bar & Category filter pills                  │
   │  • Custom user templates with XSS-safe gallery         │
   │  • Direct custom template upload & quick deletion      │
   └───────────┬────────────────────────────────────────────┘
               │
               ▼
   ┌────────────────────────────────────────────────────────┐
   │                    EDITOR STUDIO                       │
   │  • Real-time HTML5 2D Canvas Engine                    │
   │  • Classic Top/Bottom meme text + outline stroke       │
   │  • Freeform draggable text overlays (pointer capture)  │
   │  • Multi-font selection, color pickers, padding bars   │
   │  • AI banner only (no AI)                              │
   │  • Instant PNG export & Web Share API                  │
   └───────────┬────────────────────────────────────────────┘
               │
               ▼
   ┌────────────────────────────────────────────────────────┐
   │               OPTIONAL CLOUD ECOSYSTEM                 │
   │  • Clerk accounts (modal, /sign-in)                    │
   │  • Automatic user attribution for custom templates     │
   │  • Clerk UserButton + sign-out                         │
   └────────────────────────────────────────────────────────┘
```

### Core Design Principles

1. **Zero-Latency Creation**: Users land directly in the experience. Creating or customizing a meme requires no waiting for server cold-starts or backend image queues.
2. **Tactile Meme Culture Aesthetics**: Near-black obsidian canvas (`#0a0a0c`) contrasted against high-voltage electric meme yellow (`#f4ff39`), refined with crisp Inter typography, JetBrains Mono eyebrows, and classic Impact display text.
3. **Deterministic State Continuity**: Visual layouts (such as the landing scatter gallery) are deterministically generated and cached in `localStorage` to avoid jarring reshuffles on back-navigation.
4. **Client-First Privacy & Security**: All image manipulations remain on the user's device. User-uploaded custom templates are safely isolated in client-side storage with comprehensive XSS protection and safe URI validation.
5. **Direct Manipulation**: Draggable text layers utilize pointer capture and normalized coordinate spaces ($[0, 1] \times [0, 1]$) to ensure pixel-perfect positioning across device orientations.

---

## 2. Visual Design System

### 2.1 Color Palette & Theme Tokens

The theme is configured using Tailwind CSS v4 (`@theme` in `src/styles/global.css`):

| Token Name | Hex / Value | Semantic Role & Application |
| :--- | :--- | :--- |
| `--color-primary` | `#f4ff39` | High-voltage meme yellow; primary CTA button, active highlights, selection fill |
| `--color-on-primary` | `#0a0a0a` | Deep obsidian ink for optimal contrast on primary yellow surfaces |
| `--color-canvas-soft` | `#0a0a0c` | Deep body canvas background for clean dark-mode depth |
| `--color-canvas` | `#131316` | Elevated surface tone for modals, cards, and dropdown containers |
| `--color-canvas-soft-2` | `#1c1c21` | Secondary surface tone for inset controls, wells, and toolbars |
| `--color-ink` | `#f5f5f5` | High-contrast off-white for headings and primary copy |
| `--color-body` | `#b8b8b8` | Neutral light slate for subheadings, captions, and secondary links |
| `--color-mute` | `#7d7d85` | Subdued slate for metadata, placeholders, and subtle borders |
| `--color-hairline` | `rgba(255,255,255,0.10)` | 1px border dividers, floating pill outlines, and separator rules |
| `--color-hairline-strong`| `rgba(255,255,255,0.24)` | High-contrast boundaries, active ring indicators, and card hovers |
| `--color-cyan` | `#50e3c2` | Electric cyan for editor status indicators and secondary gradients |
| `--color-violet` | `#a855f7` | Deep purple for atmospheric brand glow and badge highlights |
| `--color-highlight-pink` | `#ff2d95` | Neon magenta for playful accents and hero gradient stops |
| `--color-success` | `#3ddc97` | Vivid emerald for positive auth alerts and copy confirmations |
| `--color-error` | `#ff5470` | Coral red for auth validation failures and destructive actions |

### 2.2 Atmospheric Brand Mesh Gradient

Applied as an ambient background layer behind the hero viewports:

```css
.mesh-gradient {
  background-image:
    radial-gradient(circle at 15% 20%, #007cf0 0%, transparent 45%),
    radial-gradient(circle at 85% 15%, #50e3c2 0%, transparent 40%),
    radial-gradient(circle at 75% 70%, #ff2d95 0%, transparent 45%),
    radial-gradient(circle at 30% 85%, #a855f7 0%, transparent 45%),
    radial-gradient(circle at 60% 40%, #f9cb28 0%, transparent 40%);
  filter: blur(70px) saturate(160%);
  opacity: 0.4;
}
```

### 2.3 Typography Matrix

| Font Hierarchy | Family | Weights | Role & Applications |
| :--- | :--- | :--- | :--- |
| **Narrative & UI** | Inter | 400, 500, 600, 700 | Primary UI labels, body text, buttons, modals, navigation |
| **Technical / Monospace** | JetBrains Mono | 400, 500 | Slogans ("MAKE MEMES, NOT MEETINGS."), badges, metadata |
| **Meme Overlay** | Impact, Plain Black (Slim), Arial Black, Anton, Bebas Neue, Montserrat, Oswald, Comic Sans, Times New Roman, JetBrains Mono | 600 – 900 | Canvas text rendering with a soft shadow (`ctx.shadowBlur`) instead of an outline stroke |

---

## 3. Technology Stack & Directory Structure

```
                          ┌───────────────────────────┐
                          │     Astro v7 Platform     │
                          │  Static / Island Router   │
                          └─────────────┬─────────────┘
                                         │
            ┌────────────────────────────┼────────────────────────────┐
            ▼                            ▼                            ▼
 ┌───────────────────────┐    ┌──────────────────────┐    ┌───────────────────────┐
 │   Astro Page Shells   │    │  React 19 Islands    │    │ Client Storage / SDKs │
 │  • index.astro        │    │  • MemeMaker.tsx     │    │  • IndexedDB Store    │
 │  • templates.astro    │    │  • AdminLogin.tsx    │    │  • Clerk + Supabase   │
 │  • edit.astro         │    │  • AdminStudio.tsx   │    │  • Web Share / Canvas │
 │  • about/contact/...  │    │  (no UI library)     │    │  • templateCache.ts   │
 └───────────────────────┘    └──────────────────────┘    └───────────────────────┘
```

### 3.1 Stack Breakdown

- **Framework**: [Astro v7](https://docs.astro.build) with `output: 'server'` on the Vercel adapter — every route renders on demand; `/admin/*` also sets `prerender = false`.
- **Interactive Islands**: [React 19](https://react.dev) (`@astrojs/react`) hydrated with `client:load` (editor, admin login) and `client:only` (admin studio).
- **Styling Architecture**: [Tailwind CSS v4](https://tailwindcss.com) via `@tailwindcss/vite`, `@theme` tokens in `src/styles/global.css`, plus scoped CSS in `MemeMaker.css`.
- **Components**: hand-written Astro shells and React components. `components.json` exists but **shadcn/ui is not installed** — there is no `src/components/ui/`, no Radix, `clsx`, `tailwind-merge` or `class-variance-authority` dependency.
- **Identity & Auth**: End-user accounts are [Clerk](https://clerk.com) (`@clerk/astro`, `clerkMiddleware()` in `src/middleware.ts`) — `<SignInButton mode="modal">` in the header, `<SignIn />`/`<SignUp />` on `/sign-in` and `/sign-up`, and `$authStore` on the client. The **admin** area still uses Supabase email/password (`@supabase/supabase-js`): the access token is mirrored into the `mm-auth-token` cookie so the `/admin` server guard can validate it.
- **Client Storage Engine**: Custom dual-tier storage (`src/lib/imageStore.ts`) leveraging IndexedDB v2 with graceful `localStorage`/`sessionStorage` synchronization and automatic quota recovery.
- **Testing**: [Vitest](https://vitest.dev) suite with JSDOM and Fake IndexedDB simulating client environments.
- **Architecture Knowledge Graph**: [Graphify](https://github.com) AST dependency extraction and continuous graph tracking.

---

## 4. Pages & Routes Architecture

### 4.1 Home Page (`/` — `src/pages/index.astro`)

The high-conversion entry point combining interactive visual exploration with instant upload:

1. **Floating 20-Card Scatter Gallery**:
   - Renders 20 popular meme templates from `/templates/cdn/{id}.webp`.
   - Utilizes `getLandingTemplatesLayout()` to calculate and persist random positions, widths, rotations, and z-indices in `localStorage`.
   - Hovering smoothly scales cards (`scale(1.08)`), resets tilt to `0deg`, and promotes z-index.
   - Clicking any card saves the template URL and navigates directly to `/edit?template={id}`.
2. **Central Upload Dropzone**:
   - High-contrast frosted glass container with smooth drop state animation (`is-dragging`).
   - Supports drag-and-drop or manual file picking (`.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`).
   - Reads files via `FileReader`, generates a unique custom template ID, saves to IndexedDB with Supabase user ID attribution (`userId`), and redirects to `/edit?custom={id}`.

### 4.2 Templates Gallery (`/templates` — `src/pages/templates.astro`)

The comprehensive template discovery hub:

1. **Filter Categories**:
   - Category navigation pills: *All*, *Trending*, *Classics*, *Reactions*, *Gaming*, and *Custom*.
   - Dynamic counter badges showing template counts per category.
2. **Real-time Search**:
   - Client-side search filtering template titles and tags instantly as the user types.
3. **Custom User Templates Section**:
   - Dynamically loads custom templates saved in IndexedDB / localStorage.
   - Built with strict XSS sanitization (`escapeHtml`, `CSS.escape`, `encodeURIComponent`, and safe URI protocol checks).
   - Card features a quick "Delete" button with confirmation prompt, and an "Edit template" overlay button.
4. **Direct Upload Card**:
   - Seamless dropzone card integrated directly within the masonry grid allowing new template additions on the fly.

### 4.3 Studio Editor (`/edit` — `src/pages/edit.astro` & `src/components/MemeMaker.tsx`)

The core editing environment features a responsive 2-column layout: the canvas on the left, a rounded control panel on the right (below on mobile). Text is the default tab (captions and extra layers), Style contains font size and options, and Media holds upload/search/template picking. Tabs preserve edits and support arrow keys, Home and End. Generate, Reset, Download and Share remain in the footer across all tabs.

1. **2D Canvas Rendering Engine**:
   - Canvas logic size is `clamp(1000, natural image width, 1600)` px, with aspect ratio preserved; the buffer is only reallocated when the source dimensions change.
   - Classic captions render white fill with a soft dark shadow (`ctx.shadowBlur ≈ size / 15`) — there is **no** stroke/outline pass. Slim-black captions render as flat fill at weight 600.
   - During editing, text is a hardware-accelerated **DOM overlay**; `drawMeme(true)` paints it into the canvas only for export. Anything not drawn there is missing from the PNG.
   - Draggable overlays use normalized coordinates $(x, y) \in [0, 1] \times [0, 1]$, clamped to `[0.02, 0.98]`, with pointer capture (`setPointerCapture`) and rAF-throttled pointer math.
2. **Rich Typography & Styling Controls**:
   - Font catalogue from `AVAILABLE_MEME_FONTS`: Impact, Plain Black (Slim), Arial Black, Anton, Bebas Neue, Montserrat, Oswald, Comic Sans, Times New Roman, JetBrains Mono. (No Pacifico, Roboto or Open Sans.)
   - Real-time font size slider (range 20px to 100px) plus per-box font resize via drag handles.
   - Per-box text colour, drag, rotate (±4° snap to 0/90/180/270), and width resize. Active handles and controls use the shared primary yellow token; passive hover has no blue outline.
3. **Template Picker & Alias Matching**:
   - Thumbnail grid of the 20 CDN templates with a debounced (150 ms) search field; selecting one resets per-box overrides.
   - Robust alias mapping (`TEMPLATE_ALIAS_MAP`) resolving friendly names (e.g., `distracted-boyfriend`, `change-my-mind`, `buff-doge`, `anakin-and-padme`, `harold`) to numeric template IDs; unknown ids resolve against the active catalog before falling back to template 1. A catalog template’s resolved image URL is persisted and restored; late catalog or image decode callbacks cannot replace a newer selection.
4. **AI** — not implemented. The editor's "MemeMaker AI" banner is static marketing copy and there is no caption generator or model call.
5. **Export & Sharing Pipeline**:
   - `Generate` is disabled until the current image decodes and composes a **PNG** synchronously (`canvas.toDataURL("image/png")`). Inline status/error text explains failed loads and exports; JPEG and WebP export are not implemented.
   - `Download` saves that data URL as `mememaker-meme.png` via a temporary anchor.
   - `Share` uses the Web Share API with the PNG file when `navigator.canShare({ files })` allows it; otherwise it copies the text "My Meme created with MemeMaker" to the clipboard.
   - Optional watermark stamps "MemeMaker" bottom-left on the exported canvas only.

### 4.4 Global Navigation & Modals

1. **Header Pill (`src/components/Header.astro`)**:
   - Floating pill navigation bar (`bg-[#1b1b1b]/95 backdrop-blur-xl`).
   - Centered monospace slogan: `"MAKE MEMES, NOT MEETINGS."`.
   - Clerk-driven auth state:
     - `<Show when="signed-out">` renders `<SignInButton mode="modal">` (the "Sign in" pill).
     - `<Show when="signed-in">` renders Clerk's `<UserButton>` (avatar, manage account, sign out).
2. **Auth Pages (`src/pages/sign-in.astro`, `src/pages/sign-up.astro`)**:
   - Clerk-hosted `<SignIn />` / `<SignUp />` components for deep links and redirects.
   - Providers (Google, GitHub, magic link, password), MFA and branding live in the Clerk dashboard, not in this repo.
   - `src/components/Footer.astro` opens the same Clerk UI programmatically through `$clerkStore` (`openSignIn`, `openSignUp`, `openUserProfile`), falling back to `/sign-in`.
3. **Footer Pill (`src/components/Footer.astro`)**:
   - Sleek footer container housing brand mark, copyright, and navigation links to About, Contact, Privacy, Terms, and GitHub.
4. **Utility Routes**:
   - `/about`: Project story, mission, and technology overview.
   - `/contact`: Contact channel and feedback details.
   - `/privacy` & `/terms`: Legal disclosures and terms of use.
   - `/404` & `/500`: Custom stylized error pages keeping users within the application flow.
   - `/sitemap.xml`: Auto-generated XML sitemap covering all canonical routes.

---

## 5. Client Data Flow & Storage Architecture

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Page as Web Page (index/templates)
    participant IDB as IndexedDB (imageStore)
    participant LS as LocalStorage Fallback
    participant Editor as Editor (MemeMaker.tsx)
    participant Canvas as HTML5 Canvas 2D
    participant OS as Browser / OS Share

    User->>Page: Uploads image file
    Page->>IDB: saveCustomTemplate(newTemplate)
    IDB-->>LS: setLocalStorageTemplates(sync)
    Page->>IDB: saveImage(dataUrl)
    IDB-->>LS: localStorage.setItem(KEY, dataUrl)
    Page->>Editor: Navigate to /edit?custom={id}
    Editor->>IDB: loadImage() / loadCustomTemplate(id)
    IDB-->>Editor: Resolves template image DataURL
    Editor->>Canvas: drawImage() & renderTextLayers()
    User->>Editor: Edits text, drags overlays, adjusts styles
    Editor->>Canvas: Live interactive re-render
    User->>Editor: Clicks "Download" or "Share"
    Editor->>Canvas: toDataURL("image/png")
    Editor->>OS: Download file / navigator.share()
```

### 5.1 Dual-Tier Storage Engine (`src/lib/imageStore.ts`)

- **Database**: `meme-image-store`, Version: `2`
- **Object Stores**:
  - `images`: Key-value store for transient editor images (`pending-meme-image`).
  - `custom_templates`: Structured store with `id` keypath and indexes on `userId` and `createdAt`.
- **Quota Exceeded Recovery**:
  - When saving large base64 images, `localStorage` may throw a `QuotaExceededError`.
  - `saveImage()` catches quota exceptions, immediately clears the stale key to prevent corrupt state, and falls back seamlessly to IndexedDB which provides hundreds of megabytes of reliable storage.

### 5.2 Deterministic Layout Cache (`src/lib/templateCache.ts`)

- Stores the computed positions, sizes, and tilt angles of cards on the landing page in `mememaker_landing_layout_v2` (trending id order lives in `mememaker_trending_templates`).
- Prevents annoying layout shifts and reshuffling when navigating back to the homepage from the editor or templates catalog.

---

## 6. Security Architecture

1. **XSS Protection in Client Templates**:
   - Custom template names are strictly sanitized using `escapeHtml()` before insertion into any HTML string or attribute.
   - Template IDs in URL parameters are encoded with `encodeURIComponent()`.
   - DOM lookups sanitize identifiers using `CSS.escape()`.
2. **Safe Image URL Protocol Enforcement**:
   - Dynamic template preview images validate protocol prefixes (`data:image/`, `blob:`, `/`, `http://`, `https://`), preventing `javascript:` injection attacks.
3. **Client-Isolated Image Processing**:
   - User photos and canvas edits remain entirely on the client's device, eliminating cloud exposure or server leak vectors for private images.
4. **Transport-Scoped Security Headers** (`vercel.json`):
   - Strict CSP, HSTS (2 years, preload), `X-Frame-Options: DENY`, `nosniff`, and a restrictive `Permissions-Policy`. Any new third-party origin must be added to the CSP or it is silently blocked.
   - The CSP allowlists Clerk explicitly: FAPI hosts and `https://challenges.cloudflare.com` in `script-src`, the FAPI hosts plus `https://*.protect.clerk.com:*` in `connect-src`, `frame-src` for the bot-protection iframe, and `worker-src 'self' blob:`. See PRD §10.10 for the exact directives and the production-FAPI caveat.
5. **Admin Route Guard**:
   - `/admin/templates` is server-rendered (`prerender = false`). `adminSignIn` mirrors the Supabase access token into the `mm-auth-token` cookie (`src/lib/sessionCookie.ts`); the page verifies that token with Supabase (`auth.getUser`), checks membership in `public.admin_users`, and redirects to `/admin/login` otherwise. Because the header is Clerk-only, an expired mirrored token costs one bounce through `/admin/login`, which rewrites it. RLS on `templates` remains the actual write protection — the guard only avoids shipping the admin shell to unauthenticated visitors.

---

## 7. Verification & Quality Gates

The codebase enforces quality via an automated Vitest test suite and static build validation:

- **Unit Tests (`tests/`)** — 10 files, 104 tests:
  - `templateBoxes.test.ts`: Box coordinates/bounds, drag clamping, handle placement, font scaling (no double-scale), rotation snapping, and preview/export size parity across viewports.
  - `editorSelection.test.ts`: Mounted editor coverage for invalid IDs, catalog URL persistence and restoration, out-of-order callbacks, image readiness, immediate PNG export, failure handling, editor tab state and keyboard navigation.
  - `memeMaker.test.ts`: Template names, alias resolution (including `doge` → 8 and `harold` → 20), and the uppercase-on-canvas rule.
  - `adminTemplates.test.ts`: Fallback templates, DB fetch, admin save preserving rotation/width/font ratio, and the font catalogue.
  - `performanceTdd.test.ts`: Template cache + invalidation, sessionStorage persistence, search matching, pagination, and lazy session detection.
  - `imageStore.test.ts`: Quota error handling, IndexedDB CRUD, localStorage syncing, custom-template CRUD and `userId` scoping.
  - `auth.test.ts`: legacy Supabase OAuth helpers (redirect cleaning, query/hash error parsing) and the admin session cookie.
  - `avatar.test.ts`: legacy avatar helpers — URL resolution, metadata precedence, and null safety (the UI now uses Clerk's `UserButton`).
  - `templateCache.test.ts`: Layout generation determinism and corruption recovery.
  - `sitemap.test.ts`: Comprehensive static route verification in the generated sitemap.
- **Build Verification**:
  - `npm test`: Runs the Vitest suite (104 tests across 10 files).
  - `npm run build`: Executes `astro build` (`output: 'server'` + Vercel function bundle).
  - `graphify update .`: Synchronizes the project's architectural knowledge graph.
