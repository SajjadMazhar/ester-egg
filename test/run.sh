#!/usr/bin/env bash
# Runs test/test.html in headless Chrome and prints the results.
set -euo pipefail
cd "$(dirname "$0")"
CHROME="${CHROME:-$(command -v google-chrome || command -v chromium || command -v chromium-browser)}"
title=$("$CHROME" --headless=new --disable-gpu --allow-file-access-from-files --dump-dom "file://$PWD/test.html" 2>/dev/null \
  | grep -o '<title>.*</title>' | sed -e 's/<title>//' -e 's/<\/title>//')
echo "$title" | tr '|' '\n' | sed 's/^ *//'
case "$title" in PASSED*) exit 0 ;; *) exit 1 ;; esac
