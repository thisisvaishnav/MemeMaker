#!/usr/bin/env bash
#
# Docs-sync gate.
#
# A pull request that changes application code under src/ must also update PRD.md in
# the same PR, because PRD.md is the file every agent reads first (see "Docs Sync" in
# AGENTS.md for the full change -> document map).
#
# Usage:
#   BASE_REF=main scripts/check-docs-sync.sh        # locally, against origin/main
#   BASE_REF=origin/main scripts/check-docs-sync.sh # a ref that is already fetched
#
# Runs entirely offline against git refs, so it costs nothing and needs no secrets.
set -euo pipefail

BASE_REF="${BASE_REF:-main}"
PRD_PATH="PRD.md"
CODE_PREFIX="src/"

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

SRC_FILES="$(printf '%s\n' "${CHANGED_FILES}" | grep -E "^${CODE_PREFIX}" || true)"

if [ -z "${SRC_FILES}" ]; then
  echo "No files under ${CODE_PREFIX} changed — PRD.md update not required."
  exit 0
fi

if printf '%s\n' "${CHANGED_FILES}" | grep -qx "${PRD_PATH}"; then
  echo "Code under ${CODE_PREFIX} changed and ${PRD_PATH} was updated — docs sync OK."
  exit 0
fi

echo "::error::This PR changes ${CODE_PREFIX} but does not update ${PRD_PATH}."
echo
echo "Changed under ${CODE_PREFIX}:"
while IFS= read -r file; do
  [ -n "$file" ] && echo "  - $file"
done <<< "${SRC_FILES}"
echo
echo "Update the part of ${PRD_PATH} this change invalidates, in this same PR:"
echo "  - a feature/flow          -> §3 journey, §4 FR-x.y row"
echo "  - a route or redirect     -> §5"
echo "  - a data/storage key      -> §6"
echo "  - a source file added/renamed/responsibility changed -> §9.1 code map"
echo "  - a gap fixed or created  -> §10, §12 roadmap"
echo "  - a test added/removed    -> §11 test map and counts"
echo
echo "See 'Docs Sync' in AGENTS.md for the full change -> document map."
exit 1
