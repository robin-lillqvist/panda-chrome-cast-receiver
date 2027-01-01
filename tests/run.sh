#!/bin/bash
# Runs the checks in Chrome: with config.js, and with config.example.js. CHROME=<path> for another Chrome or Chromium.
cd "$(dirname "$0")/.." || exit 1
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
failed=0
for config in config.js config.example.js; do
  cp player.css player.js tests/*.js "$work"; cp "$config" "$work/config.js"
  sed -e 's|https://www.gstatic.com[^"]*|stand-in.js|' -e 's|</body>|<script src="checks.js"></script></body>|' index.html > "$work/page.html"
  result=$("$CHROME" --headless --disable-gpu --allow-file-access-from-files --user-data-dir="$work/profile" --virtual-time-budget=3000 --dump-dom "file://$work/page.html" 2>/dev/null | grep -oE '(ok   |FAIL ).*' | sed 's/<\/pre>.*//')
  passed=$(grep -c '^ok' <<< "$result")
  echo "$config: $passed passed"
  grep '^FAIL' <<< "$result" && failed=1
  [ "$passed" -gt 0 ] || { echo "nothing ran"; failed=1; }
done
exit $failed
