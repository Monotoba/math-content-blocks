#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

while IFS= read -r -d '' file; do
  php -l "$file" >/dev/null
  echo "PHP OK: ${file#./}"
done < <(find . -name '*.php' -print0)

if command -v node >/dev/null 2>&1; then
  while IFS= read -r -d '' file; do
    node --check "$file" >/dev/null
    echo "JS OK: ${file#./}"
  done < <(find . -name '*.js' -print0)
  node -e "JSON.parse(require('fs').readFileSync('blocks/math/block.json','utf8')); console.log('JSON OK: blocks/math/block.json');"
else
  echo "Node not found; skipping JS syntax checks."
fi

php tests/smoke.php

echo "Smoke tests completed."
