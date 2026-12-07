#!/bin/bash
# Runs today's tests against the app as it was at c938dd8. BASELINE=1 turns every
# regression() into a test that must fail; the controls must still pass.
set -euo pipefail
cd "$(dirname "$0")/.."
old=$(mktemp -d)/old
git worktree add --detach "$old" c938dd8
trap 'git worktree remove --force "$old"' EXIT
ln -s "$PWD/node_modules" "$old/node_modules"
cp -R src/regressions src/test "$old/src/"
cp vitest.config.ts "$old/"
rm "$old/vitest.config.js"
(cd "$old" && BASELINE=1 npx vitest run src/regressions src/test --reporter=verbose)
BASELINE=1 APP_DIR="$old" npx playwright test
