#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
grep -Fq 'BSD 2-Clause License' "$root/LICENSE"
grep -Fq 'Copyright (c) 2026 Randall Morgan and OpenAI' "$root/LICENSE"
grep -Fq 'Redistributions of source code must retain' "$root/LICENSE"
grep -Fq 'Redistributions in binary form must reproduce' "$root/LICENSE"
grep -Fq 'License: BSD-2-Clause' "$root/math-content-blocks.php"
grep -Fq 'License: BSD-2-Clause' "$root/readme.txt"
grep -Fq '[BSD 2-Clause License](LICENSE)' "$root/README.md"

if grep -Eq 'MIT License|License: MIT|License-MIT' \
  "$root/LICENSE" "$root/math-content-blocks.php" "$root/readme.txt" "$root/README.md"; then
  echo 'Obsolete MIT declaration found' >&2
  exit 1
fi

echo 'BSD 2-Clause declarations validated.'
