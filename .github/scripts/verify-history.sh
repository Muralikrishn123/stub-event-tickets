#!/usr/bin/env bash
# Checks out every commit in order and runs the backend and frontend tests,
# writing a table to the GitHub job summary. Red (test-first) commits are
# expected to fail; every other commit is expected to pass.
set -u

summary="${GITHUB_STEP_SUMMARY:-/dev/stdout}"
work="$(mktemp -d)"
git worktree add -q "$work" HEAD

declare -A installed_for

run_suite() { # $1 = backend|frontend
  local dir="$work/$1"
  [ -f "$dir/package.json" ] || { echo "–"; return; }
  [ -d "$dir/tests" ] || [ -d "$dir/src" ] || { echo "–"; return; }
  local hash
  hash="$(sha1sum "$dir/package.json" | cut -d' ' -f1)"
  if [ "${installed_for[$1]:-}" != "$hash" ]; then
    (cd "$dir" && npm install --no-audit --no-fund --silent >/dev/null 2>&1)
    installed_for[$1]="$hash"
  fi
  local out
  # GITHUB_STEP_SUMMARY is cleared so Vitest does not write its own report into the table.
  if out="$(cd "$dir" && GITHUB_STEP_SUMMARY= npm test --silent 2>&1)"; then
    echo "✅ $(grep -Eo '[0-9]+ passed' <<<"$out" | tail -1)"
  elif grep -qiE 'No tests found|no test files found' <<<"$out"; then
    echo "–"
  else
    local failed
    failed="$(grep -Eo '[0-9]+ failed' <<<"$out" | tail -1)"
    echo "❌ ${failed:-does not run yet}"
  fi
}

{
  echo "## Tests at every commit"
  echo
  echo "| # | Commit | Backend | Frontend | Expected |"
  echo "| --- | --- | --- | --- | --- |"
} >>"$summary"

i=0
for sha in $(git rev-list --reverse HEAD); do
  i=$((i + 1))
  subject="$(git log -1 --format=%s "$sha")"
  git -C "$work" checkout -q --detach "$sha"
  # node_modules survive checkouts because they are git-ignored.
  backend="$(run_suite backend)"
  frontend="$(run_suite frontend)"
  expected="pass"
  [[ "$subject" == *"(red)"* ]] && expected="fail (test-first)"
  echo "| $i | \`${sha:0:7}\` $subject | $backend | $frontend | $expected |" >>"$summary"
done

git worktree remove --force "$work"
