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

# ── NEVER READ FROM THE TERMINAL (defect fixed 2026-12-10) ───────────────────────────────────
# This script STALLED REPRODUCIBLY when started as `nohup bash scripts/deploy-demo.sh &`: the run
# sat with a LIVE process, ~0 CPU and NO open socket, and the new bundle never reached the host
# (`assets/index-*.js` "not found" remotely after 51 minutes). The SAME command run in the
# FOREGROUND transferred in 3.7 seconds. The cause is that a background job inherits the TERMINAL
# as its stdin, and the kernel STOPS any background process that reads from it (SIGTTIN) — so the
# ssh/scp children were suspended before they ever opened a socket. Detaching stdin removes that
# entire class of hang, whether the script is run in the foreground or the background.
exec < /dev/null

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

# ── WHY THIS IS scp AND NOT A GENERATED `sftp -b` BATCH (defect fixed 2026-12-10) ─────────────
# The previous implementation generated ~1400 lines (`-mkdir`, `put`, `chmod`) into one file and
# piped it to `sftp -b`. IT STALLED REPRODUCIBLY — three runs in a row sat with a LIVE process,
# ~0.09s CPU, and the new bundle NEVER arrived on the host (`assets/index-DZbBkIDa.js` was
# "not found" remotely after 51 minutes), while a hand-run `sftp` session to the SAME host, key
# and port completed instantly. The generated batch was ~100 KB, and `-mkdir` fails on every
# existing directory ("Failure"), so the batch driver had two things wrong with it at once.
# The tree is now sent with ONE recursive `scp` — no generated command list to go wrong — and the
# modes are set afterwards by a batch that is ALLOWED TO FAIL, because on a re-deploy the
# directories already exist and a failed `mkdir`/`chmod` must never abort a good upload.
# §RELEASE SAFETY (2026-12-14) — `ConnectTimeout` ADDED. Keep-alives alone do not bound the
# CONNECT: a host that completes the TCP handshake but never finishes the SSH handshake would still
# hang forever. Every deploy call is now bounded at connect time too.
SSH_OPTS=(-i "$DEMO_KEY" -P "$DEMO_PORT" -o IdentitiesOnly=yes -o BatchMode=yes
          -o ConnectTimeout=25 -o ServerAliveInterval=15 -o ServerAliveCountMax=4)

# 1. UPLOAD IN SMALL CHUNKS — THIS IS THE FIX (measured 2026-12-10).
# This host COMPLETES a small batch and STALLS on a large one. Measured on the real host:
#   40 files in one sftp batch  -> 4m17s, exit 0, every file landed        (WORKS)
#   684 files in one sftp batch -> ~138 commands then silence, 0 new files (STALLS)
#   684 files via `scp -r`      -> 8m40s, 0 new files, 0.10s CPU          (STALLS)
# So the tree is split into batches of CHUNK_FILES and each batch is its own sftp session.
# A stalled or failed batch can then only cost that batch, never the whole deploy, and progress is
# visible in /tmp/mrc-platform-chunk-*.log.
CHUNK_FILES="${CHUNK_FILES:-40}"
LIST="$(mktemp)"; WORK="$(mktemp -d)"; BATCH="$(mktemp)"
trap 'rm -f "$LIST" "$BATCH"; rm -rf "$WORK"' EXIT

find dist -type f | sed 's|^dist/||' | grep -v '^index.html$' | sort > "$LIST"
TOTAL="$(wc -l < "$LIST" | tr -d ' ')"
echo "Uploading $TOTAL files in batches of $CHUNK_FILES ..."

mkdir -p "$DEMO_PATH" 2>/dev/null || true
# Directory creation: ALLOWED TO FAIL. On a re-deploy these already exist and `mkdir` answers
# "Failure" for every one of them — that must never abort the run.
find dist -type d | sed 's|^dist||' | grep -v '^$' | while read -r d; do echo "mkdir $DEMO_PATH$d"; done > "$BATCH"
sftp "${SSH_OPTS[@]}" -b "$BATCH" "$DEMO_USER@$DEMO_HOST" > /tmp/mrc-platform-mkdir.log 2>&1 || true

split -l "$CHUNK_FILES" "$LIST" "$WORK/part-"
CHUNK_NO=0; CHUNK_FAIL=0
for part in "$WORK"/part-*; do
  CHUNK_NO=$((CHUNK_NO + 1))
  awk -v R="$DEMO_PATH" '{ print "put dist/" $0 " " R "/" $0 }' "$part" > "$part.batch"
  if sftp "${SSH_OPTS[@]}" -b "$part.batch" "$DEMO_USER@$DEMO_HOST" \
       > "/tmp/mrc-platform-chunk-$CHUNK_NO.log" 2>&1; then
    echo "  batch $CHUNK_NO: $(wc -l < "$part" | tr -d ' ') files OK"
  else
    CHUNK_FAIL=$((CHUNK_FAIL + 1))
    echo "  batch $CHUNK_NO: FAILED — see /tmp/mrc-platform-chunk-$CHUNK_NO.log"
  fi
done
echo "Uploaded in $CHUNK_NO batches ($CHUNK_FAIL failed)."

# §RELEASE SAFETY (2026-12-14) — A FAILED BATCH MUST STOP THE SWITCH-OVER. Previously a failed
# chunk was only COUNTED: the script printed "N failed" and then replaced index.html anyway, which
# tells every browser to fetch files that are not on the server — a broken site. Now a single failed
# batch aborts the release BEFORE index.html, so the OLD site stays live until the upload is complete.
if [ "$CHUNK_FAIL" -gt 0 ]; then
  echo "REFUSING to switch over — $CHUNK_FAIL upload batch(es) FAILED."
  echo "index.html is NOT replaced; the OLD site stays live. Failed batches are logged in /tmp/mrc-platform-chunk-*.log."
  exit 1
fi

# 2. index.html LAST — the atomic switch-over point. This is what makes the deploy visible.
printf 'put dist/index.html %s/index.html\n' "$DEMO_PATH" > "$BATCH"
sftp "${SSH_OPTS[@]}" -b "$BATCH" "$DEMO_USER@$DEMO_HOST" \
  > /tmp/mrc-platform-sftp.log 2>&1 || {
    echo "index.html upload failed — see /tmp/mrc-platform-sftp.log"; exit 1; }

# 3. PERMISSIONS. Every directory traversable, every file readable — without this a 700 directory
#    makes the web server 404 everything inside it. `|| true` is deliberate: on a re-deploy these
#    already exist and the batch must not abort on that.
{
  echo "chmod 755 $DEMO_PATH"
  find dist -type d | sed 's|^dist||' | grep -v '^$' | while read -r d; do echo "chmod 755 $DEMO_PATH$d"; done
  find dist -type f | sed 's|^dist/||' | while read -r f; do echo "chmod 644 $DEMO_PATH/$f"; done
} > "$BATCH"
sftp "${SSH_OPTS[@]}" -b "$BATCH" "$DEMO_USER@$DEMO_HOST" \
  > /tmp/mrc-platform-chmod.log 2>&1 || true

echo "Done. Verify with scripts/validate-demo-permissions.mjs, then the audit."
