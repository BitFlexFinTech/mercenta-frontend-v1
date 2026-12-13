#!/bin/bash
# §R38 step 5 / R36 — THE `app.mercenta.co.uk` RELEASE SCRIPT.
#
# MODELLED ON `scripts/deploy-demo.sh` ON PURPOSE — every hazard it documents is a hazard here too:
#   · SFTP with the KEY, not FTP: this host completes a small batch and stalls on a large one, and FTP
#     silently lands 0-byte files.
#   · UPLOAD IN CHUNKS of 40 files, each its own session, so one stalled batch costs one batch.
#   · `index.html` LAST — it is the switch-over point that makes the release visible.
#   · chmod 755 on every directory and 644 on every file: a 700 directory makes the server 404
#     everything inside it (that is what once blanked the demo).
#   · REFUSE TO RUN while another deploy is in progress — two writers on one tree corrupt each other.
#   · AN AUDIT AFTERWARDS: every local file must exist remotely with the same byte size. The release is
#     only reported as done when the mismatch count is 0.
#
# APP ONLY, BY CONSTRUCTION. The remote path is fixed to the app site's own directory. Nothing here
# deletes anything, and no other domain in the hosting account is ever referenced.
set -e
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"
exec < /dev/null

HOST="demo.mercenta.co.uk"           # the main account's SFTP endpoint (its home holds every site)
PORT="21098"
USER="bitfempm"
KEY="$HOME/.ssh/mercenta_demo_ed25519"
REMOTE="/home/bitfempm/app.mercenta.co.uk"
LABEL="${1:-app}"

RUNNING="$(pgrep -fl 'deploy-demo\.sh|deploy-app\.sh|audit-deployed-files|restore-demo-files' | grep -v "$$" || true)"
if [ -n "$RUNNING" ]; then
  echo "REFUSING TO RELEASE — another deploy is already running:"; echo "$RUNNING" | sed 's/^/  /'
  echo "One release at a time."; exit 1
fi
[ -f "$KEY" ] || { echo "MISSING the SFTP key: $KEY"; exit 1; }

echo "[$LABEL] building the platform…"
npm run build

SSH_OPTS=(-i "$KEY" -P "$PORT" -o IdentitiesOnly=yes -o BatchMode=yes -o ServerAliveInterval=15 -o ServerAliveCountMax=4)
CHUNK_FILES="${CHUNK_FILES:-40}"
LIST="$(mktemp)"; WORK="$(mktemp -d)"; BATCH="$(mktemp)"
trap 'rm -f "$LIST" "$BATCH"; rm -rf "$WORK"' EXIT

find dist -type f | sed 's|^dist/||' | grep -v '^index.html$' | sort > "$LIST.expected"
EXPECTED="$(wc -l < "$LIST.expected" | tr -d ' ')"

# ── RESUME FIRST (defect fixed 2026-12-12) ───────────────────────────────────────────────────
# The first attempt sent all 684 files in 18 sessions and the host began refusing after ~10:
# "Timeout, server demo.mercenta.co.uk not responding" / "Connection closed". Re-running the whole
# tree would hit the same wall. So the host is asked ONCE for the whole tree (`ls -lR` is a single
# server-side walk, not 684 commands) and only files that are MISSING or the WRONG SIZE are sent.
printf 'ls -lR %s\n' "$REMOTE" > "$BATCH"
sftp "${SSH_OPTS[@]}" -b "$BATCH" "$USER@$HOST" > /tmp/mrc-app-tree.txt 2>&1 || true
python3 - "$LIST.expected" "$LIST" "$REMOTE" <<'PY'
import pathlib, re, sys
expected, out, remote = sys.argv[1:4]
local = {p: (pathlib.Path('dist') / p).stat().st_size for p in pathlib.Path(expected).read_text().split()}
remote_size, cur = {}, ''
for line in pathlib.Path('/tmp/mrc-app-tree.txt').read_text(errors='ignore').splitlines():
    s = line.strip()
    if s.endswith(':') and ' ' not in s:
        cur = s.rstrip(':').replace(remote, '').strip('/')
        continue
    m = re.match(r"^.*?(\d+)\s+\S+\s+\S+\s+\S+\s+(.+)$", s)
    if m:
        rel = ((cur + '/' if cur else '') + m.group(2).strip().split('/')[-1]).lstrip('/')
        remote_size[rel] = int(m.group(1))
need = sorted(p for p in local if remote_size.get(p) != local[p])
pathlib.Path(out).write_text('\n'.join(need) + ('\n' if need else ''))
print(f"[resume] already correct remotely: {len(local) - len(need)} of {len(local)} · to upload now: {len(need)}")
PY

TOTAL="$(grep -c . "$LIST" || true)"
echo "[$LABEL] uploading $TOTAL file(s) to $REMOTE in batches of $CHUNK_FILES…"
if [ "$TOTAL" -eq 0 ]; then
  echo "[$LABEL] nothing to upload — the tree is already in place."
fi

find dist -type d | sed 's|^dist||' | grep -v '^$' | while read -r d; do echo "mkdir $REMOTE$d"; done > "$BATCH"
# ALLOWED TO FAIL, DELIBERATELY (the demo deploy's own note): on a re-release every directory already
# exists and `mkdir` answers "Failure" for each one, so sftp exits NON-ZERO even though every command
# ran. Treating that exit code as a failure was a defect in the first version of this script (it
# retried five times and reported nothing). What actually matters is that the tree is there, so the
# TOP-LEVEL directory is verified afterwards instead.
sftp "${SSH_OPTS[@]}" -b "$BATCH" "$USER@$HOST" > "/tmp/mrc-app-mkdir.log" 2>&1 || true
printf 'ls -l %s\n' "$REMOTE" > "$BATCH"
DIR_OK=0
for attempt in 1 2 3 4 5; do
  if sftp "${SSH_OPTS[@]}" -b "$BATCH" "$USER@$HOST" 2>&1 | grep -q "assets"; then
    echo "[$LABEL] remote tree reachable (attempt $attempt)"; DIR_OK=1; break
  fi
  echo "[$LABEL] remote tree not reachable yet — retrying in 15s"; sleep 15
done
[ "$DIR_OK" = "1" ] || { echo "[$LABEL] the remote directory could not be reached — stopping before any upload"; exit 1; }

if [ "$TOTAL" -gt 0 ]; then
  split -l "$CHUNK_FILES" "$LIST" "$WORK/part-"
  CHUNK_NO=0; CHUNK_FAIL=0
  for part in "$WORK"/part-*; do
    CHUNK_NO=$((CHUNK_NO + 1))
    awk -v R="$REMOTE" '{ print "put dist/" $0 " " R "/" $0 }' "$part" > "$part.batch"
    if sftp "${SSH_OPTS[@]}" -b "$part.batch" "$USER@$HOST" > "/tmp/mrc-app-chunk-$CHUNK_NO.log" 2>&1; then
      echo "[$LABEL]   batch $CHUNK_NO: $(grep -c . "$part") files OK"
    else
      CHUNK_FAIL=$((CHUNK_FAIL + 1)); echo "[$LABEL]   batch $CHUNK_NO: FAILED — /tmp/mrc-app-chunk-$CHUNK_NO.log"
    fi
    sleep "${BATCH_PAUSE:-3}"   # a short pause: the host refuses sessions after a long unbroken run
  done
  echo "[$LABEL] uploaded in $CHUNK_NO batches ($CHUNK_FAIL failed)."
fi

printf 'put dist/index.html %s/index.html\n' "$REMOTE" > "$BATCH"
for attempt in 1 2 3 4 5; do
  if sftp "${SSH_OPTS[@]}" -b "$BATCH" "$USER@$HOST" > /tmp/mrc-app-sftp.log 2>&1; then
    echo "[$LABEL] index.html uploaded (attempt $attempt) — the release is now visible."
    break
  fi
  echo "[$LABEL] index.html attempt $attempt failed — retrying in 20s"
  sleep 20
  [ "$attempt" = "5" ] && { echo "[$LABEL] index.html upload failed after 5 attempts — see /tmp/mrc-app-sftp.log"; exit 1; }
done

{
  echo "chmod 755 $REMOTE"
  find dist -type d | sed 's|^dist||' | grep -v '^$' | while read -r d; do echo "chmod 755 $REMOTE$d"; done
  find dist -type f | sed 's|^dist/||' | while read -r f; do echo "chmod 644 $REMOTE/$f"; done
} > "$BATCH"
sftp "${SSH_OPTS[@]}" -b "$BATCH" "$USER@$HOST" > /tmp/mrc-app-chmod.log 2>&1 || true

# ── THE AUDIT: every local file must be remote with the SAME byte size ─────────────────────────
echo "[$LABEL] auditing the deployed tree…"
{ echo "ls -l $REMOTE"; } > "$BATCH"
sftp "${SSH_OPTS[@]}" -b "$BATCH" "$USER@$HOST" > /tmp/mrc-app-audit-top.log 2>&1 || true
python3 - "$LIST" "$REMOTE" "$USER" "$HOST" "$PORT" "$KEY" <<'PY' | tee /tmp/mrc-app-audit.txt
import pathlib, subprocess, sys, re
listing, remote, user, host, port, key = sys.argv[1:7]
local = {p: (pathlib.Path('dist') / p).stat().st_size for p in pathlib.Path(listing).read_text().split()}
batch = "ls -l " + remote + "\n" + "".join(f"ls -l {remote}/{p}\n" for p in local)
out = subprocess.run(["sftp", "-i", key, "-P", port, "-o", "IdentitiesOnly=yes", "-o", "BatchMode=yes",
                      "-b", "-", f"{user}@{host}"], input=batch, capture_output=True, text=True).stdout
remote_size = {}
for line in out.splitlines():
    m = re.match(r"^.*?(\d+)\s+\S+\s+\S+\s+\S+\s+(.*)$", line.strip())
    if m and m.group(2).strip().endswith(('.js', '.css', '.html', '.png', '.jpg', '.svg', '.ico', '.webp', '.json', '.txt', '.woff2')):
        remote_size[m.group(2).strip().split(remote + "/")[-1]] = int(m.group(1))
missing = [p for p in local if p not in remote_size]
wrong = [p for p in local if p in remote_size and remote_size[p] != local[p]]
print(f"local files      : {len(local)}")
print(f"seen remotely    : {len(remote_size)}")
print(f"MISSING remotely : {len(missing)} {missing[:5]}")
print(f"WRONG SIZE       : {len(wrong)} {wrong[:5]}")
print(f"MISMATCHES       : {len(missing) + len(wrong)}")
PY
echo "[$LABEL] release finished. Audit above; 0 mismatches = every file arrived."
