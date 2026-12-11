#!/bin/bash
# §P7 housekeeping — refresh the PLATFORM's review ZIP, in the platform's OWN folder,
# with ONE name, overwritten. Mirrors the homepage script's exclusion list and its
# credential guard. Resolves its own root so a rename cannot break it.
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"
mkdir -p "Review Zip"
TMP="Review Zip/.mercenta-frontend-v1-review.zip.tmp"
OUT="Review Zip/mercenta-frontend-v1-review.zip"
rm -f "$TMP"
zip -q -r "$TMP" . \
  -x "node_modules/*" "*/node_modules/*" "dist/*" "build/*" ".git/*" \
  "Review Zip/*" "*.zip" \
  ".reference/*" ".skills/*" ".bugpatrol/*" \
  "test-screenshots/*" "forensic-captures/*" "playwright-report/*" \
  "test-results/*" "e2e-report/*" \
  "Admin Accounts/*" "Random/*" "Company Documents/*" "0. Company Documents/*" \
  "Parterships/*" "Partnerships/*" \
  ".env" ".env.*" "*.pem" "*.key" "*.p12" "*.pfx"

LEAKS=$(unzip -Z1 "$TMP" | grep -E '^\.env' | grep -v '^\.env\.example$' || true)
if [ -n "$LEAKS" ]; then
  echo "SECURITY FAIL — the review ZIP contains environment files:" >&2
  echo "$LEAKS" >&2
  rm -f "$TMP"
  exit 1
fi
mv -f "$TMP" "$OUT"
echo "Credential guard: PASS — no .env file is inside the archive."
echo "Review zip: $(du -h "$OUT" | cut -f1) at $PROJECT_ROOT/$OUT"
