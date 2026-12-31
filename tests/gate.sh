#!/bin/sh
# Run before every push: sh tests/gate.sh
# If it does not end with "Gate passed.", do not push.
# This is a check to pass, not permission to push. The owner approves every change before it is committed.
cd "$(dirname "$0")/.." || exit 1
if ! git fetch -q origin 2>/dev/null || ! git rev-parse -q --verify origin/main >/dev/null 2>&1; then
  echo "STOP: could not get the live app from GitHub, so there is nothing to compare with."; exit 1
fi
if ! git diff --quiet origin/main -- index.html; then
  live=$(git show origin/main:index.html | grep -o "const APP_VERSION='[0-9]*'" | head -1)
  mine=$(grep -o "const APP_VERSION='[0-9]*'" index.html | head -1)
  if [ "$live" = "$mine" ]; then echo "STOP: raise APP_VERSION by one."; exit 1; fi
  if ! git show origin/main:index.html | cmp -s - previous.html; then echo "STOP: previous.html is not the live app. Run: git show origin/main:index.html > previous.html"; exit 1; fi
fi
# room-browser runs the test room (scarlet.html) in a real browser. It was added after Dec 29, when an evening of room changes went out unrun and broken.
# voice holds the Dec 30 cases: app notes are not her texts, she carries what she starts, her own history is one place.
# reconcile holds the version 310 cases: one story for her friends, her hometown, saved claims, the questions her history missed.
# master holds the second part of 310: the meme step and what the December 30 master prompt adds.
# overhaul holds the version 312 cases: several texts in a row, late replies, retired facts, repeated openers, read-only prompt building.
for t in check character voice reconcile master overhaul overhaul2 overhaul3 overhaul4 v314 character-browser room-browser; do
  out=$(node "tests/$t.js" 2>&1); code=$?
  last=$(echo "$out" | grep -E 'checks passed|failed|Skipped|STOPPED' | tail -1)
  echo "$t: $last"
  if [ $code -ne 0 ]; then echo "STOP: tests/$t.js did not pass."; exit 1; fi
  case "$last" in
    *"checks passed"*) ;;
    *) echo "STOP: tests/$t.js did not run its checks here. The browser test needs Playwright and Chrome."; exit 1;;
  esac
done
# tests/storage-browser.js is not part of this gate: it takes about 3 minutes and needs the full git history.
# Run it by hand when anything about saving or starting up changes.
new=$(git ls-files --others --exclude-standard)
if [ -n "$new" ]; then
  echo "Note: git is not tracking these files, so a push would not include them:"
  echo "$new" | sed 's/^/  /'
fi
if ! git diff --quiet HEAD --; then
  echo "Checks passed on the files in this folder, but these changes are not committed, so a push would not include them:"
  git diff --name-only HEAD -- | sed 's/^/  /'
  echo "Not ready to push: get the owner's approval, commit, then run this gate again."
  exit 1
fi
echo "Gate passed."
