# MemeMaker

Free, browser-based meme creator — live at **[realmememaker.com](https://realmememaker.com)**.

Built with Astro 7, React 19, Tailwind CSS v4, Clerk (user accounts) and Supabase (data + admin), deployed on Vercel.

## 🚀 Project Structure

```text
/
├── public/                 # static assets, /templates/cdn/<id>.webp template images
├── src/
│   ├── components/         # Astro shells (Header, Footer) + React islands
│   │   ├── MemeMaker.tsx   # the editor island (/edit)
│   │   └── admin/          # AdminLogin.tsx, AdminStudio.tsx
│   ├── layouts/Layout.astro
│   ├── lib/                # isomorphic TS modules (storage, Supabase, session cookie, helpers)
│   ├── middleware.ts       # Clerk middleware (runs on every request)
│   ├── pages/              # file-based routes (incl. /sign-in and /sign-up)
│   └── styles/global.css   # Tailwind v4 @theme tokens
├── supabase/migrations/    # SQL applied via the Supabase SQL editor / MCP
├── tests/                  # Vitest suite
├── graphify-out/           # Graphify knowledge graph
├── PRD.md                  # product spec + per-file lookup map
└── package.json
```

Start with [`PRD.md`](./PRD.md) — it maps every module to its responsibility so you do not need to read
all of `src/` to get oriented.

> **Keep `PRD.md`, this README and `DESIGN.md` in sync with the code.** Adding, changing or removing a
> feature means updating the matching PRD section (and the README/DESIGN claims it invalidates) in the same
> PR — see *Docs Sync* in [`AGENTS.md`](./AGENTS.md) for the change → document map. This is enforced: a PR
> that changes `src/`, `tests/`, `vercel.json`, `astro.config.mjs`, `package.json`, `.env.example` or
> `supabase/migrations/` without touching `PRD.md` fails the `docs-sync` CI check
> ([`.github/workflows/docs-sync.yml`](./.github/workflows/docs-sync.yml)).

Astro looks for `.astro` or `.md` files in the `src/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `src/components/`, but that's where Astro/React/Vue/Svelte/Preact components typically live.

Any static assets, like images, can be placed in the `public/` directory.

## 🛠️ Tech Stack & Integrations

- **Production Domain**: [realmememaker.com](https://realmememaker.com)
- **Hosting & Analytics**: [Vercel](https://vercel.com) (Speed Insights enabled)
- **Framework**: [Astro 7](https://astro.build)
- **UI & Islands**: [React 19](https://react.dev) (`@astrojs/react`) with hand-written components — **no component library is installed** (see below)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com)
- **User Accounts**: [Clerk](https://clerk.com) (`@clerk/astro`) — modal sign-in from the header plus `/sign-in` and `/sign-up` pages; `src/middleware.ts` wraps every request with `clerkMiddleware()`
- **Database & Admin Auth**: [Supabase](https://supabase.com) — templates, `admin_users`, storage, and the email/password admin login (integrated via Supabase MCP)
- **Icons**: hand-written inline SVG — **no icon library is installed**
- **Codebase Knowledge Graph**: [Graphify](https://github.com/safishamsi/graphify)

## 🧠 Codebase Knowledge Graph (Graphify)

This project uses **Graphify** to construct and maintain an intelligent knowledge graph of the codebase architecture, AST relationships, and dependencies.

- **Interactive Graph Visualization**: Open [`graphify-out/graph.html`](./graphify-out/graph.html) in your browser to explore the full interactive visual knowledge graph.
- **Audit & Structure Report**: See [`graphify-out/GRAPH_REPORT.md`](./graphify-out/GRAPH_REPORT.md) for detected clusters, god nodes, and architecture insights.
- **Raw Graph Data**: Available at [`graphify-out/graph.json`](./graphify-out/graph.json).

### Graphify Commands

```bash
# Rebuild the codebase knowledge graph
npm run graphify
# or directly via CLI:
graphify extract . --code-only && graphify cluster-only .

# Export / update interactive HTML visualization
npm run graphify:export

# Query the codebase architecture via Graphify CLI
graphify query "How do the meme components interact?"
```

## 🧩 Components, Storage & Export

### Components

`components.json` exists (shadcn/ui config), but **no shadcn components are installed** —
there is no `src/components/ui/` directory and no `clsx`, `tailwind-merge`, `class-variance-authority`
or Radix dependency. UI is written directly with Tailwind v4 classes in Astro shells and React islands.

Current UI surface:

| File | Role |
| --- | --- |
| `src/components/Header.astro` | floating nav pill + Clerk `<SignInButton>` / `<UserButton>` |
| `src/pages/sign-in.astro`, `src/pages/sign-up.astro` | Clerk-hosted `<SignIn />` / `<SignUp />` pages |
| `src/middleware.ts` | `clerkMiddleware()` — attaches Clerk auth to every request |
| `src/components/Footer.astro` | footer pill |
| `src/components/MemeMaker.tsx` | editor island (`/edit`), unified Text/Style/Media control panel and persistent export footer |
| `src/components/admin/AdminLogin.tsx` | admin sign-in form |
| `src/components/admin/AdminStudio.tsx` | admin template studio |

### Browser storage

All persistence is client-side unless noted. Keys:

| Key | Layer | Purpose |
| --- | --- | --- |
| `pending-meme-image` | localStorage → sessionStorage → IndexedDB `images` | image the editor is about to open |
| `pending-template-url` | same | selected bundled or resolved catalog image URL |
| `mememaker_custom_templates` | localStorage (mirror of IndexedDB `custom_templates`) | user uploads |
| `mememaker_template_overrides` | localStorage | offline/admin template edits |
| `mememaker_db_templates_cache` | sessionStorage + memory (5 min) | template list cache |
| `mememaker_landing_layout_v2` | localStorage | deterministic scatter layout |
| `mememaker_trending_templates` | localStorage | shuffled trending ids |
| `sb-<ref>-auth-token` | localStorage (Supabase) | **admin** sign-in session (end users are Clerk) |
| `__session` (+ `__clerk_db_jwt` in dev) | Clerk-managed cookies | end-user session |
| `mm-auth-token` | cookie (`Path=/`, `SameSite=Lax`) | admin access-token mirror read by the `/admin` server guard |

IndexedDB database `meme-image-store` v2 holds `images` and `custom_templates`
(indexes `userId`, `createdAt`).

### Export

**PNG only.** After the selected image finishes decoding, `Generate` composes the canvas synchronously to a PNG data URL and `Download` saves it as
`mememaker-meme.png`; Share uses the Web Share API with that PNG file and falls back to copying
link text to the clipboard. JPEG/WebP export does not exist yet. Text is drawn onto the canvas
only for the export — during editing it is a DOM overlay — so anything visible but not drawn in
`drawMeme(true)` will be missing from the PNG.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm test`                | Runs the Vitest suite (10 files, 104 tests)        |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run graphify`        | Rebuilds Graphify codebase knowledge graph       |
| `npm run graphify:export` | Exports interactive graph HTML                   |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

See `AGENTS.md` for development workflow notes (e.g. running the dev server in background mode).

## 🌐 Deployment & DNS

The site is deployed on **Vercel** and served at `realmememaker.com`.

| Record | Type | Value | Purpose |
|--------|------|-------|---------|
| `@` | `A` | `216.198.79.1` | Root domain → Vercel (current Anycast IP) |
| `www` | `CNAME` | `ba09899e1eb8f243.vercel-dns-017.com.` | www subdomain → Vercel (project-specific — confirm in Vercel → Settings → Domains) |

**DNS is managed in GoDaddy** (nameservers: `ns59.domaincontrol.com` / `ns60.domaincontrol.com`).

> ⚠️ If you ever see `ERR_CERT_COMMON_NAME_INVALID` on the site, the most likely cause is the GoDaddy `A` record for `@` being changed to the wrong IP. Reset it to `216.198.79.1` (`76.76.21.21` is Vercel's older IP and is no longer what this domain points at). See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for the full runbook.

## 👀 Want to learn more?

Feel free to check [the Astro documentation](https://docs.astro.build) or jump into their [Discord server](https://astro.build/chat).
