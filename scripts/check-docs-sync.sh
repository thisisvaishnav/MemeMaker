#!/usr/bin/env bash
#
# Docs-sync gate.
#
# A pull request that changes something PRD.md states as fact must also update PRD.md in the
# same PR, because PRD.md is the file every agent reads first (see "Docs Sync" in AGENTS.md
# for the full change -> document map).
#
# The watched set is deliberately short — source code plus the few files whose contents
# PRD.md quotes:
#
#   src/                  code, routes, components
#   vercel.json           security headers, CSP, caching
#   astro.config.mjs      integrations, output mode, chunking
#   package.json          dependencies, scripts
#   .env.example          environment variables
#   supabase/migrations/  schema and RLS
#   tests/                test map and counts
#
# Lockfiles, generated output (dist/, graphify-out/) and the docs themselves are not watched:
# a lockfile bump or a README typo invalidates nothing here.
#
# What this cannot do: judge whether the PRD.md edit is accurate. It closes the "forgot to
# document it" hole, not the "documented it badly" one — review owns that.
#
# Usage:
#   BASE_REF=main scripts/check-docs-sync.sh        # locally, against origin/main
#   BASE_REF=origin/main scripts/check-docs-sync.sh # a ref that is already fetched
#
# Runs entirely offline against git refs, so it costs nothing and needs no secrets.
set -euo pipefail

BASE_REF="${BASE_REF:-main}"
PRD_PATH="PRD.md"

# Watched path (anchored extended regex) | the PRD.md sections it invalidates.
# Parallel arrays on purpose: macOS ships bash 3.2, which has no associative arrays.
WATCHED_PATHS=(
  '^src/'
  '^vercel\.json$'
  '^astro\.config\.mjs$'
  '^package\.json$'
  '^\.env\.example$'
  '^supabase/migrations/'
  '^tests/'
)
WATCHED_HINTS=(
  '§3 journey, §4 FR-x.y row, §9.1 code map, §11 test map'
  '§8 security row, §9.1 security/caching row, §10.10 CSP table'
  '§7 architecture (integrations, output mode), §9.1 Clerk row'
  '§7/§8 stack and bundle budget, §11 commands'
  '§10.9 environment variables'
  '§6.1 schema and the RLS sentence'
  '§11 test map and test counts (same counts in README "npm test" row)'
)

case "$BASE_REF" in
  refs/* | origin/*) BASE_REF_SHA="$BASE_REF" ;;
  *) BASE_REF_SHA="refs/remotes/origin/${BASE_REF}" ;;
esac

# Make sure the base branch is fetched. CI checks out with full history, so this is
# usually a no-op; it keeps a shallow clone working too.
if ! git rev-parse --verify --quiet "${BASE_REF_SHA}^{commit}" >/dev/null; then
  git fetch --no-tags --depth=200 origin \
    "+refs/heads/${BASE_REF#origin/}:${BASE_REF_SHA}" >/dev/null 2>&1 || true
fi

if ! git rev-parse --verify --quiet "${BASE_REF_SHA}^{commit}" >/dev/null; then
  echo "::error::Cannot resolve base ref '${BASE_REF}'. Fetch it first, or run CI with fetch-depth: 0."
  exit 1
fi

if ! MERGE_BASE="$(git merge-base "${BASE_REF_SHA}" HEAD)"; then
  echo "::error::No merge base between '${BASE_REF}' and HEAD. CI needs full history (actions/checkout fetch-depth: 0)."
  exit 1
fi

CHANGED_FILES="$(git diff --name-only "${MERGE_BASE}" HEAD)"

# Collect every watched file the PR touched, with the sections that describe it.
REPORT=""
WATCHED=0
for i in "${!WATCHED_PATHS[@]}"; do
  HITS="$(printf '%s\n' "${CHANGED_FILES}" | grep -E "${WATCHED_PATHS[$i]}" || true)"
  [ -n "${HITS}" ] || continue
  WATCHED=1
  while IFS= read -r file; do
    [ -n "${file}" ] || continue
    REPORT="${REPORT}  - ${file}
      -> ${WATCHED_HINTS[$i]}
"
  done <<< "${HITS}"
done

if [ "${WATCHED}" -eq 0 ]; then
  echo "Nothing watched changed — ${PRD_PATH} update not required."
  exit 0
fi

if printf '%s\n' "${CHANGED_FILES}" | grep -qx "${PRD_PATH}"; then
  echo "Watched files changed and ${PRD_PATH} was updated — docs sync OK."
  exit 0
fi

echo "::error::This PR changes files that ${PRD_PATH} documents, but does not update ${PRD_PATH}."
echo
echo "What needs a doc update:"
printf '%s\n' "${REPORT}"
echo "Update the sections above that this change invalidates, in this same PR."
echo "See 'Docs Sync' in AGENTS.md for the full change -> document map."
exit 1
