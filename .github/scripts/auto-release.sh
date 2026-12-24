#!/usr/bin/env bash
# The steps of .github/workflows/soms-auto-release.yml:
#   merge    test the waiting SignuDoc update and merge it
#   release  publish our release for the SignuDoc version on main
#   report   open an issue saying why the run stopped
# Tested by auto-release.test.sh.
set -euo pipefail

UPSTREAM=NYLLON-SOFTWARE/SignuDoc
OWNER=untamed-jr
ISSUE_TITLE="SignuDoc update needs attention"
REASON_FILE="$RUNNER_TEMP/auto-release-reason"
POLL_SECONDS="${POLL_SECONDS:-30}"

fail() {
  echo "::error::$1"
  echo "$1" > "$REASON_FILE"
  exit 1
}

file_on() { # <commit> <path>
  gh api "repos/$GH_REPO/contents/$2?ref=$1" -H "Accept: application/vnd.github.raw+json"
}

wait_for_vercel() { # <commit> <what to say when it fails>
  local state
  for _ in $(seq 60); do
    state=$(gh api "repos/$GH_REPO/commits/$1/status" \
      --jq '[.statuses[] | select(.context == "Vercel")][0].state // "pending"')
    case "$state" in
      success) return ;;
      failure | error) fail "$2" ;;
    esac
    sleep "$POLL_SECONDS"
  done
  fail "$2 (no answer from Vercel in time)"
}

latest_ci_run() { # <branch>
  gh api "repos/$GH_REPO/actions/workflows/ci.yml/runs?event=workflow_dispatch&branch=$1&per_page=1" \
    --jq '.workflow_runs[0].id // 0'
}

merge() {
  # GitHub switches weekly schedules off after 60 days without a commit;
  # switching it on again restarts that clock.
  gh api -X PUT "repos/$GH_REPO/actions/workflows/update-signudoc.yml/enable" > /dev/null

  case "${UPDATE_RESULT:-success}" in
    success) ;;
    *) fail "The Update SignuDoc run stopped, usually because the new version and our own changes touch the same lines. The live site is unchanged. Details: $UPDATE_URL" ;;
  esac

  local latest current branch pr number sha before run result
  latest=$(gh api "repos/$UPSTREAM/releases/latest" --jq .tag_name)
  [[ "$latest" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || fail "SignuDoc's latest release has an unexpected version: $latest"
  current="v$(file_on main package.json | jq -r .version)"
  if [ "$(printf '%s\n' "$latest" "$current" | sort -V | tail -n 1)" = "$current" ]; then
    echo "Already on SignuDoc $current."
    return
  fi

  # Only a branch in this repository: anyone can open a pull request from a
  # fork under the same branch name.
  branch="signudoc-update/$latest"
  pr=$(gh pr list --head "$branch" --base main --state open --json number,headRefOid,isCrossRepository \
    --jq '[.[] | select(.isCrossRepository | not)][0] // empty | "\(.number) \(.headRefOid)"')
  [ -n "$pr" ] || fail "SignuDoc $latest is out, but there is no update pull request for it. Run Update SignuDoc from the Actions tab. The live site is unchanged."
  read -r number sha <<< "$pr"

  # Test what will go live, not the update on top of an older main.
  if [ "$(gh api "repos/$GH_REPO/compare/main...$sha" --jq .behind_by)" != "0" ]; then
    gh api -X PUT "repos/$GH_REPO/pulls/$number/update-branch" -f expected_head_sha="$sha" > /dev/null ||
      fail "Pull request #$number (SignuDoc $latest) clashes with newer changes on main. The live site is unchanged."
    for _ in $(seq 10); do
      result=$(gh api "repos/$GH_REPO/pulls/$number" --jq .head.sha)
      [ "$result" = "$sha" ] || break
      sleep "$POLL_SECONDS"
    done
    [ "$result" != "$sha" ] || fail "Pull request #$number could not be brought up to date with main. The live site is unchanged."
    sha="$result"
  fi

  # GitHub runs no checks on a pull request a workflow opened, so start them.
  before=$(latest_ci_run "$branch")
  gh workflow run ci.yml --ref "$branch"
  run="$before"
  for _ in $(seq 20); do
    run=$(latest_ci_run "$branch")
    [ "$run" = "$before" ] || break
    sleep "$POLL_SECONDS"
  done
  [ "$run" != "$before" ] || fail "The tests for pull request #$number did not start. The live site is unchanged."

  result=""
  for _ in $(seq 120); do
    result=$(gh api "repos/$GH_REPO/actions/runs/$run" --jq '.conclusion // ""')
    [ -z "$result" ] || break
    sleep "$POLL_SECONDS"
  done
  [ "$result" = "success" ] ||
    fail "The tests did not pass for SignuDoc $latest (pull request #$number), so it was not merged. The live site is unchanged. Tests: https://github.com/$GH_REPO/actions/runs/$run"
  wait_for_vercel "$sha" "Vercel could not build the preview of SignuDoc $latest (pull request #$number), so it was not merged. The live site is unchanged."

  # Only the commit that was tested.
  gh pr merge "$number" --merge --match-head-commit "$sha" ||
    fail "Pull request #$number passed its tests but GitHub refused the merge. The live site is unchanged."
}

# Our version moves at the same level as SignuDoc's, without a trailing .0.
next_version() { # <our last tag> <SignuDoc then> <SignuDoc now>
  local major minor patch from to
  IFS=. read -r major minor patch <<< "${1#v}"
  IFS=. read -ra from <<< "${2#v}"
  IFS=. read -ra to <<< "${3#v}"
  if [ "${from[0]}" != "${to[0]}" ]; then
    echo "v$((major + 1)).0"
  elif [ "${from[1]}" != "${to[1]}" ]; then
    echo "v$major.$((minor + 1))"
  else
    echo "v$major.$minor.$((${patch:-0} + 1))"
  fi
}

# SignuDoc's changelog between the two versions. Names lose their @, so
# nobody is notified, and #12 points at SignuDoc's repository, not ours.
changes_between() { # <SignuDoc then> <SignuDoc now>, changelog on stdin
  awk -v from="## [${1#v}]" -v to="## [${2#v}]" '
    index($0, to) == 1 { inside = 1 }
    index($0, from) == 1 { inside = 0 }
    inside' |
    sed -E "s/(^|[^[:alnum:]])@([[:alnum:]])/\1\2/g; s~(^|[ (])#([0-9]+)~\1$UPSTREAM#\2~g"
}

release() {
  local sha current ours title theirs next notes
  sha=$(gh api "repos/$GH_REPO/commits/main" --jq .sha)
  current="v$(file_on "$sha" package.json | jq -r .version)"
  IFS=$'\t' read -r ours title < <(gh api "repos/$GH_REPO/releases/latest" --jq '[.tag_name, .name] | @tsv')
  theirs=$(sed -nE 's/.*\(SignuDoc (v[0-9]+\.[0-9]+\.[0-9]+)\).*/\1/p' <<< "$title")
  [ -n "$theirs" ] || fail "The title of our latest release ($ours) does not name a SignuDoc version, so the next release could not be numbered."
  if [ "$theirs" = "$current" ]; then
    echo "$ours already covers SignuDoc $current."
    return
  fi

  wait_for_vercel "$sha" "SignuDoc $current was merged, but Vercel could not put it live, so no release was published. The site stays on the previous version. Its database changes may already be applied."

  next=$(next_version "$ours" "$theirs" "$current")
  notes="$RUNNER_TEMP/notes.md"
  {
    echo "**SOMS e-signatures $next (SignuDoc $current)**"
    echo
    echo "Brings in SignuDoc [$current](https://github.com/$UPSTREAM/releases/tag/$current), up from $theirs. Tested, merged and released automatically."
    echo
    file_on "$sha" CHANGELOG.md | changes_between "$theirs" "$current"
  } > "$notes"
  gh release create "$next" --target "$sha" --title "$next (SignuDoc $current)" --notes-file "$notes" --latest ||
    fail "SignuDoc $current is live, but the release $next could not be published."

  # The update went through, so an earlier warning is settled.
  gh issue list --state open --author "app/github-actions" --json number,title \
    --jq ".[] | select(.title == \"$ISSUE_TITLE\") | .number" |
    while read -r number; do
      gh issue close "$number" --comment "Settled: $next is live with SignuDoc $current."
    done
}

report() {
  local body open
  body="$(cat "$REASON_FILE" 2> /dev/null || echo "The automatic update stopped unexpectedly.")

Run: $RUN_URL

@$OWNER: ask Claude in the SignuDoc project to look at this."
  open=$(gh issue list --state open --author "app/github-actions" --json number,title \
    --jq "[.[] | select(.title == \"$ISSUE_TITLE\") | .number][0] // empty")
  if [ -n "$open" ]; then
    gh issue comment "$open" --body "$body"
  else
    gh issue create --title "$ISSUE_TITLE" --assignee "$OWNER" --body "$body"
  fi
}

"$1"
