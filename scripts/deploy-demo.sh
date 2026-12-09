#!/bin/bash
# §Stage 9 (2026-12-08) — THE PLATFORM'S DEMO DEPLOY, NOW OVER SFTP WITH A KEY.
#
# WHY SFTP AND NOT FTP. The FTP route is both slow and lossy on this host: a single transfer of
# 16–96 KB lands as 0 BYTES, roughly half of all attempts come back `451`, and a full 684-file
# restore measured ~3.4 files/minute (≈4–5 hours). SFTP is ONE TCP stream, so none of that applies:
# the same 684-file tree uploaded in minutes with zero 0-byte files and zero 451s.
#
# WHY chmod 755 IS PART OF THE DEPLOY, NOT AN AFTERTHOUGHT. The demo went BLANK because `assets/`
# was mode **700**: the files were all present and the right size, but the web server could not
# TRAVERSE the directory, so it answered 404 for everything inside. The audit — which asks what the
# host actually SERVES — correctly called them missing. A deploy that does not set the modes can
# re-create that outage, so it is built in and checked afterwards.
#
# DEMO ONLY, BY CONSTRUCTION. It uses the demo host, the demo path and the demo key. It never
# references app.mercenta.co.uk, mercenta.co.uk, public_html or any other domain in this account —
# which matters, because the key logs in as the MAIN account and can see every site.
set -e
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

DEMO_HOST="demo.mercenta.co.uk"
DEMO_PORT="21098"
DEMO_USER="bitfempm"
DEMO_PATH="/home/bitfempm/demo.mercenta.co.uk"
DEMO_KEY="$HOME/.ssh/mercenta_demo_ed25519"

# ── REFUSE TO RUN WHILE ANOTHER DEPLOY IS ACTIVE ─────────────────────────────────────────────
# Two concurrent deploys both used `mirror -R --delete` and deleted each other's files, which
# blanked the demo. Nothing in this script deletes anything, but two writers racing on the same
# tree is still wrong, so the guard stays.
RUNNING="$(pgrep -fl 'deploy-demo\.sh|restore-demo-files|audit-deployed-files|sftp -i|lftp' | grep -v "$$" || true)"
if [ -n "$RUNNING" ]; then
  echo "REFUSING TO DEPLOY — another deploy or transfer is already running:"
  echo "$RUNNING" | sed 's/^/  /'
  echo ""
  echo "Two concurrent writers on the same tree will corrupt each other's work."
  echo "Wait for it to finish, then re-run."
  exit 1
fi

[ -f "$DEMO_KEY" ] || { echo "MISSING the demo SSH key: $DEMO_KEY"; exit 1; }

echo "Building the platform..."
npm run build

echo "Deploying over SFTP (key) to $DEMO_HOST:$DEMO_PATH ..."
BATCH="$(mktemp)"; trap 'rm -f "$BATCH"' EXIT
{
  find dist -type d | sed 's|^dist||' | grep -v '^$' | while read -r d; do echo "-mkdir $DEMO_PATH$d"; done
  # SMALLEST FIRST, so the many tiny chunks land fast and any slow large file is isolated;
  # `index.html` LAST, so the site never points at a bundle that has not arrived yet.
  find dist -type f | sed 's|^dist/||' | grep -v '^index.html$' \
    | while read -r f; do printf '%s %s\n' "$(stat -f '%z' "dist/$f")" "$f"; done \
    | sort -n | awk -v R="$DEMO_PATH" '{ $1=""; sub(/^ /,""); print "put dist/" $0 " " R "/" $0 }'
  echo "put dist/index.html $DEMO_PATH/index.html"
  # PERMISSIONS: every directory traversable, every file readable. Without this a fresh upload can
  # leave a 700 directory and the web server 404s everything inside it.
  echo "chmod 755 $DEMO_PATH"
  find dist -type d | sed 's|^dist||' | grep -v '^$' | while read -r d; do echo "chmod 755 $DEMO_PATH$d"; done
  find dist -type f | sed 's|^dist/||' | while read -r f; do echo "chmod 644 $DEMO_PATH/$f"; done
} > "$BATCH"

sftp -i "$DEMO_KEY" -P "$DEMO_PORT" -o IdentitiesOnly=yes -o BatchMode=yes \
  -b "$BATCH" "$DEMO_USER@$DEMO_HOST" > /tmp/mrc-platform-sftp.log 2>&1 || {
    echo "SFTP reported a problem — see /tmp/mrc-platform-sftp.log"; exit 1; }

echo "Done. Verify with scripts/validate-demo-permissions.mjs, then the audit."
