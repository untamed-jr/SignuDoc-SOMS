#!/usr/bin/env bash
# Runs auto-release.sh against a stand-in for gh. No network, nothing changes.
#   .github/scripts/auto-release.test.sh
set -euo pipefail

script="$(cd "$(dirname "$0")" && pwd)/auto-release.sh"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/bin"
export RUNNER_TEMP="$work" GH_REPO=untamed-jr/SignuDoc-SOMS POLL_SECONDS=0 RUN_URL=run UPDATE_URL=update

# Answers from the variables below, and records every change in $work/log.
cat > "$work/bin/gh" << 'STUB'
#!/usr/bin/env bash
all="$*"
filter=.
args=()
while [ $# -gt 0 ]; do
  if [ "$1" = "--jq" ]; then filter="$2"; shift; else args+=("$1"); fi
  shift
done
answer() { jq -r "$filter" <<< "$1"; }
case "$all" in
  *update-signudoc.yml/enable*) ;;
  *NYLLON*releases/latest*) answer "{\"tag_name\":\"$LATEST\"}" ;;
  *releases/latest*) answer "{\"tag_name\":\"$OURS\",\"name\":\"$OURS (SignuDoc $OURS_THEIRS)\"}" ;;
  *contents/package.json*)
    if [ -e "$RUNNER_TEMP/merged" ]; then echo "{\"version\":\"${LATEST#v}\"}"; else echo "{\"version\":\"${ON_MAIN#v}\"}"; fi ;;
  *contents/CHANGELOG.md*) printf '# Changelog\n\n## [0.10.1] - x\n\nFixed by @someone (PR #12), mail a@b.c.\n\n## [0.10.0] - x\n\nOld.\n' ;;
  "pr list"*) answer "$PRS" ;;
  *compare/*) answer "{\"behind_by\":$BEHIND}" ;;
  *update-branch*) echo "update-branch" >> "$RUNNER_TEMP/log"; touch "$RUNNER_TEMP/updated"; exit "${UPDATE_BRANCH_EXIT:-0}" ;;
  *repos/*/pulls/*) if [ -e "$RUNNER_TEMP/updated" ]; then answer '{"head":{"sha":"fresh"}}'; else answer '{"head":{"sha":"tested"}}'; fi ;;
  "workflow run"*) echo "$all" >> "$RUNNER_TEMP/log"; touch "$RUNNER_TEMP/started" ;;
  *ci.yml/runs*) if [ -e "$RUNNER_TEMP/started" ]; then answer '{"workflow_runs":[{"id":2}]}'; else answer '{"workflow_runs":[{"id":1}]}'; fi ;;
  *actions/runs/2*) answer "{\"conclusion\":\"$TESTS\"}" ;;
  *commits/main\ *) answer '{"sha":"mainsha"}' ;;
  *commits/mainsha/status*) answer "{\"statuses\":[{\"context\":\"Vercel\",\"state\":\"$LIVE\"}]}" ;;
  *commits/*/status*) answer '{"statuses":[{"context":"Vercel","state":"success"}]}' ;;
  "pr merge"*) echo "$all" >> "$RUNNER_TEMP/log"; touch "$RUNNER_TEMP/merged" ;;
  "release create"*) echo "$all" >> "$RUNNER_TEMP/log" ;;
  "issue list"*) answer "$ISSUES" ;;
  "issue "*) echo "$all" >> "$RUNNER_TEMP/log" ;;
  *) echo "unexpected: gh $all" >&2; exit 99 ;;
esac
STUB
chmod +x "$work/bin/gh"
export PATH="$work/bin:$PATH"

reset() {
  rm -f "$work"/{log,merged,updated,started,notes.md,auto-release-reason}
  touch "$work/log"
  export LATEST=v0.10.1 ON_MAIN=v0.10.0 OURS=v1.2 OURS_THEIRS=v0.10.0 BEHIND=0 TESTS=success LIVE=success
  export UPDATE_RESULT=success UPDATE_BRANCH_EXIT=0 ISSUES='[]'
  export PRS='[{"number":9,"headRefOid":"evil","isCrossRepository":true},{"number":7,"headRefOid":"tested","isCrossRepository":false}]'
}
run() { "$script" "$1" > "$work/out" 2>&1; }
trap 'code=$?; [ $code = 0 ] || { echo "last output:"; cat "$work/out"; }; rm -rf "$work"' EXIT
expect() { # <what> <file> <text>
  grep -qF -- "$3" "$work/$2" || { echo "FAILED: $1"; cat "$work/out" "$work/$2"; exit 1; }
  echo "ok: $1"
}
refuses() { # <what> <reason text>
  if run merge; then echo "FAILED: $1 (did not stop)"; exit 1; fi
  expect "$1" auto-release-reason "$2"
  if grep -q "pr merge" "$work/log"; then echo "FAILED: $1 (merged anyway)"; exit 1; fi
}

reset; run merge; run release
expect "a tested update is merged, only at the tested commit" log "pr merge 7 --merge --match-head-commit tested"
expect "and released with our next number" log "release create v1.2.1 --target mainsha --title v1.2.1 (SignuDoc v0.10.1)"
expect "names do not notify and numbers point upstream" notes.md "Fixed by someone (PR NYLLON-SOFTWARE/SignuDoc#12), mail a@b.c."
if grep -q "Old\." "$work/notes.md"; then echo "FAILED: older changes in the notes"; exit 1; fi

reset; ON_MAIN=v0.10.1 OURS_THEIRS=v0.10.1; run merge; run release
[ ! -s "$work/log" ] || { echo "FAILED: up to date, but something changed"; cat "$work/log"; exit 1; }
echo "ok: nothing happens when up to date"

reset; BEHIND=2; run merge
expect "an update behind main is refreshed, and that is what merges" log "--match-head-commit fresh"

reset; BEHIND=2 UPDATE_BRANCH_EXIT=1; refuses "a clash with main stops it" "clashes with newer changes"
reset; TESTS=failure; refuses "failing tests stop it" "The tests did not pass"
reset; TESTS=cancelled; refuses "cancelled tests stop it" "The tests did not pass"
reset; UPDATE_RESULT=failure; refuses "a failed update run stops it" "The Update SignuDoc run stopped"
reset; PRS='[{"number":9,"headRefOid":"evil","isCrossRepository":true}]'; refuses "a fork's pull request is ignored" "no update pull request"

reset; ON_MAIN=v0.10.1 LIVE=failure
if run release; then echo "FAILED: released without going live"; exit 1; fi
expect "no release when Vercel fails" auto-release-reason "Vercel could not put it live"
run report; expect "a stop opens an issue for the owner" log "issue create --title SignuDoc update needs attention --assignee untamed-jr"
ISSUES='[{"number":3,"title":"SignuDoc update needs attention"}]'; run report
expect "a second stop adds to the same issue" log "issue comment 3"
LIVE=success; run release; expect "and a later success closes it" log "issue close 3"

for case in "v1.2 v0.10.0 v0.11.0 v1.3" "v1.2.1 v0.10.1 v0.10.4 v1.2.2" "v1.4.2 v0.12.0 v1.0.0 v2.0"; do
  read -r ours from to want <<< "$case"
  reset; export OURS=$ours OURS_THEIRS=$from ON_MAIN=$to LATEST=$to; run release
  expect "$ours, SignuDoc $from to $to, becomes $want" log "release create $want --"
done
echo "All passed."
