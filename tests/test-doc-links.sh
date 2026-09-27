#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
readme="$root/README.md"

for url in \
  'https://github.com/Monotoba/markdown-importer-blocks' \
  'https://github.com/Monotoba/code-content-blocks' \
  'https://github.com/Monotoba/Mermaid-WP-Block'; do
  if ! grep -Fq "$url" "$readme"; then
    echo "Missing repository link: $url" >&2
    exit 1
  fi
done

if grep -Eq '\.\./(markdown-importer-blocks|code-content-blocks|mermaid-content-blocks)' "$readme"; then
  echo 'Stale relative sibling link found' >&2
  exit 1
fi

grep -Fq 'https://cdn.jsdelivr.net/npm/mathjax@4/startup.js' "$root/math-content-blocks.php"
grep -Fq 'https://cdn.jsdelivr.net/npm/mathjax@4/startup.js' "$readme"
grep -Fq "script-src 'self' https://cdn.jsdelivr.net" "$readme"

if grep -Eq 'cdnjs\.cloudflare\.com|Pinned Library Version' "$readme"; then
  echo 'Stale MathJax CDN or version claim found' >&2
  exit 1
fi

echo 'Documentation links and CDN guidance validated.'
