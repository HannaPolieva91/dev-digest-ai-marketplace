#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
overlay=""; [ -d "$here/files" ] && overlay="$here/files"
bash "$here/../_fixture/setup.sh" "$overlay"
git rm -rq test && git commit -qm "no tests"
