## Start Here

**Read [`PRD.md`](./PRD.md) before exploring the codebase.** It contains the product requirements, the
file → responsibility lookup map (§9), the editor invariants (§10), and the quality gates (§11), so you
do not need to read all of `src/` to get oriented.

## Docs Sync — mandatory for every change

**A behaviour change is not done until the docs that describe it are updated in the same commit/PR.**
`PRD.md` is the source of truth for what the product does; `README.md`, `DESIGN.md` and `AGENTS.md` restate
parts of it. When code changes and those files do not, the next agent (or human) is actively misled — that
is worse than missing documentation.

**Enforced in CI, not just asked for.** `.github/workflows/docs-sync.yml` runs
`scripts/check-docs-sync.sh` on every pull request. If a watched file changed and `PRD.md` did not, the
`docs-sync` check fails and the PR is blocked. Watched: `src/`, `tests/`, `vercel.json`,
`astro.config.mjs`, `package.json`, `.env.example`, `supabase/migrations/` — everything whose contents this
file and `PRD.md` quote as fact. Lockfiles, `dist/` and `graphify-out/` are not watched. Run the same check
locally before pushing:

```bash
BASE_REF=main bash scripts/check-docs-sync.sh
```

The check proves a doc changed, not that it is *right* — CI cannot read a diff for accuracy. Judging the
PRD edit is still the reviewer's job.

### Change → document map

| If you change… | Update, in the same change |
|---|---|
| A feature, screen, button, validation rule or flow | `PRD.md` §3 (journey, if the steps changed) and §4 (add a new `FR-x.y` row or edit the existing one, keep priorities honest) |
| A route, redirect or 404/500 behaviour | `PRD.md` §5; check §10.8 — `src/pages/sitemap.xml.ts` and `@astrojs/sitemap` both list routes |
| A source file: added, renamed, deleted, or its responsibility changed | `PRD.md` §9.1 code-map row; `README.md` project tree |
| A storage key, IndexedDB schema or cache TTL | `PRD.md` §6.2 and `README.md` → *Browser storage*; `DESIGN.md` if the state model changed |
| A Supabase table, column, policy, RLS rule or migration | `PRD.md` §6.1 (schema **and** the RLS sentence) |
| An environment variable | `PRD.md` §10.9, `.env.example`, and `README.md`/`DEPLOYMENT.md` when it affects deploys |
| Auth, sessions or a route guard | `PRD.md` §10.2 (and FR-4.x/FR-5.x), `DESIGN.md` § identity/auth and §6 security |
| A design token, component or visual behaviour | `DESIGN.md` (tokens, component tree, the relevant page section) and `PRD.md` §8 accessibility |
| A command, script, dependency or stack choice | `AGENTS.md` (commands/stack), `README.md` (commands/stack), `PRD.md` §7/§11 |
| A test added, removed or re-scoped | `PRD.md` §11 test map **and** the test counts (also in `README.md` → `npm test` row) |
| A known gap fixed, or a new one created | `PRD.md` §10.6/§10.7 (move the item, don't just delete it) and §12 roadmap |
| DNS, hosting or deployment configuration | `AGENTS.md` DNS table, `README.md` deployment section, `DEPLOYMENT.md` |

### Rules

1. **Same change, not a follow-up PR.** The doc edit belongs in the commit that changes the behaviour.
2. **Edit only what your change invalidates.** Do not rewrite, restyle or restructure untouched sections,
   and never renumber `FR`/journey IDs that already exist — add `FR-x.y` at the end of the table.
3. **Correct claims, don't add marketing.** If a statement was already wrong, fix it to match the code and
   note it; if something is presentational or unimplemented, say so (§10.6 style).
4. **If you cannot update a doc**, say which file and why in your final message instead of silently leaving
   it stale.
5. **Docs-only changes** (typos, formatting) need nothing else — but re-read the section you touched to make
   sure the surrounding claims are still true.

### Definition of done

Before saying a change is complete:

- [ ] `npm test` passes and `npm run build` is clean (see *Project-Specific Commands* below).
- [ ] `PRD.md` describes the new behaviour: FR row, journey, route, code-map row, data/storage, tests.
- [ ] `README.md` and `DESIGN.md` still match the code (tree, stack, UI surface, storage, tokens, auth).
- [ ] `.env.example` lists any new variable; `AGENTS.md` lists any new command or dependency.
- [ ] Any watched file changed (`src/`, `tests/`, `vercel.json`, `astro.config.mjs`, `package.json`,
      `.env.example`, `supabase/migrations/`) ⇒ `PRD.md` was edited too — otherwise the `docs-sync` CI
      check fails.
- [ ] `graphify update .` has been run if code files changed.

## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)

## Project Architecture & Tech Stack (MemeMaker)

- **Production Domain**: [`realmememaker.com`](https://realmememaker.com)
- **Hosting & Deployments**: Vercel (`output: 'server'` with `@astrojs/vercel`, `@vercel/speed-insights`).
- **Framework**: Astro 7 (`astro.config.mjs`).
- **UI & Islands**: React 19 (`@astrojs/react`) with hand-written SVG icons and Tailwind CSS v4 (`@tailwindcss/vite`). No icon or component library is installed.
- **Database & Admin Auth**: Supabase (`@supabase/supabase-js`, migrations in `supabase/migrations/`) for templates, `admin_users`, storage and the admin login.
- **User Accounts**: Clerk (`@clerk/astro`, `src/middleware.ts`, `/sign-in`, `/sign-up`).
- **MCP Integrations**:
  - **Supabase MCP**: Active via `~/.gemini/config/mcp_config.json` (`project_ref=xmlcrgqhyxzmxwzuyaum`) for database inspection, docs, migrations, and SQL execution.
  - **Vercel MCP**: Not currently configured in `mcp_config.json`. Use the Vercel dashboard or CLI for deployment workflows.
- **Test Suite**: Vitest 5 (`vitest.config.ts`, test files in `tests/`).
- **Knowledge Graph**: Graphify (`graphify extract . --code-only`, graph in `graphify-out/`).

## DNS & Hosting Configuration

| Record | Type | Value | Managed In |
|--------|------|-------|-----------|
| `@` (root) | `A` | `216.198.79.1` | GoDaddy |
| `www` | `CNAME` | `cname.vercel-dns.com` | GoDaddy |

- **Registrar**: GoDaddy (`ns59.domaincontrol.com`, `ns60.domaincontrol.com`)
- **SSL**: Auto-provisioned by Vercel via Let's Encrypt
- **HSTS**: Enabled (`max-age=63072000; includeSubDomains; preload`) in `vercel.json`

- **CSP**: `vercel.json` allowlists every third-party origin (GA, Speed Insights, Supabase, Google Fonts,
  and the Clerk FAPI/Cloudflare bot-protection hosts). A new script from an unlisted origin fails only in
  deployed environments — `astro dev` sends no CSP. See PRD §10.10 before editing it.

> If `ERR_CERT_COMMON_NAME_INVALID` appears: check GoDaddy → DNS → `A` record for `@` is `216.198.79.1`
> (`76.76.21.21` is Vercel's older IP). See `DEPLOYMENT.md` for the full runbook.

## Project-Specific Commands & Verification Workflow

Project requirements take precedence over generic global rules:

1. **Development Server**: Use `astro dev --background` (managed via `astro dev stop|status|logs`).
2. **Mandatory Test Verification**:
   Before marking any feature, refactor, or bug fix complete:
   ```bash
   npm test
   ```
   All tests in `tests/` must pass cleanly without regressions.
3. **Build & Typecheck Verification**:
   ```bash
   npm run build
   ```
   Ensure Astro static/SSR compilation and TypeScript type checking succeed without errors.
4. **Docs Sync**: update `PRD.md` plus the files it mirrors (`README.md`, `DESIGN.md`, `.env.example`,
   `AGENTS.md`) in the same change — see *Docs Sync* above and its change → document map. Verified in CI by
   `scripts/check-docs-sync.sh` (`.github/workflows/docs-sync.yml`).
5. **Knowledge Graph Sync**:
   After modifying code files, update the graph:
   ```bash
   graphify update .
   ```

