#!/bin/bash
# Runs the checks in Chrome. CHROME=<path> for another Chrome or Chromium.
cd "$(dirname "$0")/.." || exit 1
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
cp *.css *.js tests/*.js "$work"
sed -e 's|https://www.gstatic.com[^"]*|stand-in.js|' -e 's|</body>|<script src="checks.js"></script></body>|' index.html > "$work/page.html"
result=$("$CHROME" --headless --disable-gpu --allow-file-access-from-files --user-data-dir="$work/profile" --virtual-time-budget=2000 --enable-logging=stderr --dump-dom "file://$work/page.html" 2> "$work/log" | grep -oE '(ok   |FAIL ).*' | sed 's/<\/pre>.*//')
grep '^FAIL' <<< "$result"
echo "$(grep -c '^ok' <<< "$result") passed, $(grep -c '^FAIL' <<< "$result") failed"
if grep "CONSOLE.*Uncaught" "$work/log"; then exit 1; fi
grep -q '^ok' <<< "$result" && ! grep -q '^FAIL' <<< "$result"
