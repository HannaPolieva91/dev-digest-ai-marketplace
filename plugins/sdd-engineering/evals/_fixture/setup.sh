#!/usr/bin/env bash
# Copies the fixture project into the empty eval workspace and commits it on a feature branch.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cp -R "$here/CLAUDE.md" "$here/README.md" "$here/package.json" "$here/src" "$here/test" .
if [ -n "${1:-}" ]; then cp -R "$1/." .; fi
git init -q -b main
git config user.email eval@example.invalid
git config user.name eval
git add -A && git commit -q -m "fixture"
git switch -q -c feature
