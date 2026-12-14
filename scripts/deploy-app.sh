#!/bin/bash
# §R38 step 5 / R36 — THE `app.mercenta.co.uk` RELEASE SCRIPT (route (b): this account has NO shell).
#
# ORDER OF SAFETY:
#   1. SNAPSHOT THE CURRENT RELEASE FIRST — the remote `index.html` and the bundle name it points at are
#      saved, so a rollback is a named record, not a guess.
#   2. Upload EVERYTHING EXCEPT `index.html`. A stalled upload therefore leaves the OLD site fully working.
#   3. `index.html` LAST, with retries and backoff — it is the switch-over point.
#   4. chmod 755 on directories, 644 on files: a directory the web server cannot traverse answers 404 for
#      everything inside it (that is what once blanked the demo).
#   5. AUDIT to 0 mismatches, listing the remote tree DIRECTORY BY DIRECTORY (this server rejects `ls -lR`)
#      and comparing every file by byte size; missing or wrong-size files are re-sent, up to 3 rounds.
#
# WHY RECURSIVE `put -r`: the host accepts only a handful of SFTP sessions before refusing them, and 684
# individual puts needed 18 sessions (9 were refused). One `put -r` per top-level folder is ~10 commands in
# ONE session.
#
# APP ONLY, BY CONSTRUCTION: the remote path is fixed to the app site's own directory.
set -e
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"
exec < /dev/null

HOST="demo.mercenta.co.uk"; PORT="21098"; USER="bitfempm"
KEY="$HOME/.ssh/mercenta_demo_ed25519"
REMOTE="/home/bitfempm/app.mercenta.co.uk"
LABEL="${1:-app}"
SSH_OPTS=(-i "$KEY" -P "$PORT" -o IdentitiesOnly=yes -o BatchMode=yes
          -o ServerAliveInterval=15 -o ServerAliveCountMax=4 -o ConnectTimeout=25)
RUNNING="$(pgrep -fl 'deploy-demo\.sh|deploy-app\.sh' | grep -v "$$" || true)"
[ -n "$RUNNING" ] && { echo "REFUSING TO RELEASE — another deploy is running:"; echo "$RUNNING"; exit 1; }
[ -f "$KEY" ] || { echo "MISSING the SFTP key: $KEY"; exit 1; }

BATCH="$(mktemp)"; SIZES="/tmp/mrc-app-remote-sizes.json"; trap 'rm -f "$BATCH"' EXIT
rm -f "$SIZES"
sftp_run() { sftp "${SSH_OPTS[@]}" -b "$1" "$USER@$HOST"; }

# §R55 DEFECT FIX (2026-12-14) — A TIME BOUND ON THE BULK UPLOAD SESSION.
# WHY: the first R55 release (2026-12-14) HUNG here. The host ACCEPTED the session and then stopped
# answering mid-upload; the session log did not grow for 8+ minutes and the release sat idle forever,
# because the bulk upload had NO time bound (the earlier R45/R61 fixes bounded only the Python AUDIT
# calls). A time bound turns that stall into a FAILURE the script can act on: the upload returns
# non-zero, the chmod and the (bounded) audit then run, and the audit RE-SENDS whatever is missing — so
# a stalled release RECOVERS instead of hanging. macOS has no `timeout`(1), so this is a portable watchdog.
UPLOAD_TIMEOUT="${UPLOAD_TIMEOUT:-900}"
bounded() { # bounded <seconds> <logfile> <sftp-batch-file>
  local secs="$1" log="$2" batch="$3" pid wd rc
  sftp "${SSH_OPTS[@]}" -b "$batch" "$USER@$HOST" > "$log" 2>&1 & pid=$!
  ( sleep "$secs"; kill -0 "$pid" 2>/dev/null && kill -TERM "$pid" 2>/dev/null ) & wd=$!
  wait "$pid" && rc=0 || rc=$?
  kill "$wd" 2>/dev/null || true
  return "$rc"
}

echo "[$LABEL] 1/6 snapshotting the current release (the rollback record)…"
printf 'get %s/index.html /tmp/app-rollback-index.html\n' "$REMOTE" > "$BATCH"
sftp_run "$BATCH" > /tmp/mrc-app-snapshot.log 2>&1 || true
OLD_ASSET="$(grep -oE 'index-[A-Za-z0-9_-]+\.js' /tmp/app-rollback-index.html 2>/dev/null | head -1 || true)"
mkdir -p docs
python3 - "$LABEL" "$OLD_ASSET" <<'PY'
import json, pathlib, sys, datetime
label, asset = sys.argv[1], sys.argv[2] or '(unknown)'
path = pathlib.Path(f"docs/app-rollback-{label}.json")
path.write_text(json.dumps({
    "label": label, "capturedAt": datetime.datetime.utcnow().isoformat() + "Z",
    "previousBuildAsset": asset,
    "howToRollBack": ("restore /tmp/app-rollback-index.html over the remote index.html, with the matching "
                      "assets/ files from the previous dist build; the bundle name above identifies it"),
}, indent=2) + "\n")
print(f"[rollback] previous build asset = {asset}  ·  record written to {path}")
PY

echo "[$LABEL] 2/6 building…"
npm run build

echo "[$LABEL] 3/6 ensuring the remote directories…"
find dist -type d | sed 's|^dist||' | grep -v '^$' | while read -r d; do echo "mkdir $REMOTE$d"; done > "$BATCH"
sftp_run "$BATCH" > /tmp/mrc-app-mkdir.log 2>&1 || true   # mkdir "Failure" on existing dirs is expected

echo "[$LABEL] 4/6 uploading everything EXCEPT index.html (recursive, one command per top-level folder)…"
# §R41 (2026-12-13) — CONTENT COPY, NOT NESTING. `put -r dist/x $REMOTE/x` copies the source dir INTO
# the existing target, so every re-release created `$REMOTE/x/x` (observed: `assets/assets/…`, one level
# deeper per release). `put -r dist/x/. $REMOTE/x/` copies the CONTENTS instead — verified against this
# server — so a re-release REPLACES the files and creates no nested duplicate.
{ for entry in $(ls dist | grep -v '^index.html$'); do
    if [ -d "dist/$entry" ]; then echo "put -r dist/$entry/. $REMOTE/$entry/";
    else echo "put dist/$entry $REMOTE/$entry"; fi
  done; } > "$BATCH"
if bounded "$UPLOAD_TIMEOUT" /tmp/mrc-app-putr.log "$BATCH"; then
  echo "[$LABEL] recursive upload session completed"
else
  echo "[$LABEL] recursive upload session FAILED or TIMED OUT (${UPLOAD_TIMEOUT}s) — the (bounded) audit below re-sends whatever is missing"
fi

echo "[$LABEL] 5/6 chmod: 755 directories, 644 files…"
{ echo "chmod 755 $REMOTE"
  find dist -type d | sed 's|^dist||' | grep -v '^$' | while read -r d; do echo "chmod 755 $REMOTE$d"; done
  find dist -type f | sed 's|^dist/||' | while read -r f; do echo "chmod 644 $REMOTE/$f"; done; } > "$BATCH"
sftp_run "$BATCH" > /tmp/mrc-app-chmod.log 2>&1 || true

echo "[$LABEL] 6/7 auditing, and re-sending anything missing or the wrong size (up to 3 rounds)…"
python3 - "$REMOTE" "$USER" "$HOST" "$PORT" "$KEY" "$LABEL" "$SIZES" <<'PY'
import json, pathlib, re, subprocess, sys, time
remote, user, host, port, key, label, sizes_path = sys.argv[1:8]
# §RELEASE SAFETY (2026-12-14) — EVERY SFTP SUB-CALL IS TIME-BOUNDED. Without a timeout a host that
# accepts the session and then stops answering makes the audit HANG INDEFINITELY (measured: an
# 11-minute silent stall, killed by hand). A timeout turns the stall into a FAILED audit, which
# aborts the run BEFORE index.html is replaced — so the OLD site stays live rather than a broken one.
SFTP_TIMEOUT = 180
def run_sftp(batch_input):
    try:
        return subprocess.run(SSH + ["-b", "-", f"{user}@{host}"], input=batch_input,
                              capture_output=True, text=True, timeout=SFTP_TIMEOUT)
    except subprocess.TimeoutExpired:
        raise SystemExit(f"[audit] the remote SFTP session STALLED for more than {SFTP_TIMEOUT}s — "
                         "the audit is FAILED; index.html is NOT replaced and the old site stays live")
# §R41 (2026-12-13) — `-b -` MUST PRECEDE the host. Appended AFTER it, sftp treats `-b` as a remote
# command and prints its USAGE (measured: stdout 0 lines, "usage: sftp …"), so the audit reported
# "seen remotely 0" and refused EVERY release. This base holds the options only; each call appends
# `-b - <host>` in the order sftp requires.
# §R45 (2026-12-14) — KEEP-ALIVES ON THE AUDIT SESSION TOO. The upload session above already set
# `ServerAliveInterval`/`ServerAliveCountMax`; the audit's own SFTP call did NOT, so when the host
# accepted the session but stopped answering, the audit HUNG INDEFINITELY (measured: an 11-minute stall
# with no round output, killed by hand). With keep-alives the same stall becomes a FAILED session the
# audit can see and retry, instead of a silent hang.
SSH = ["sftp", "-i", key, "-P", port, "-o", "IdentitiesOnly=yes", "-o", "BatchMode=yes",
       "-o", "ConnectTimeout=25", "-o", "ServerAliveInterval=15", "-o", "ServerAliveCountMax=4"]
files = subprocess.run(["bash", "-c", "find dist -type f | sed 's|^dist/||'"],
                       capture_output=True, text=True).stdout.split()
local = {p: (pathlib.Path('dist') / p).stat().st_size for p in files}

# §R41 (2026-12-13) — the SIZE is the 5th field, not the link count. The old pattern captured the
# link count (`1`) for every file, so even a COMPLETE upload looked like 685 mismatches.
# §R55 DEFECT FIX (2026-12-14) — TWO MEASURED FAULTS IN THIS AUDIT. Both were RELEASE-BLOCKING: with
# them the audit could never reach `to fix 0`, so `index.html` was never replaced and a release could
# not complete at all.
#   (a) THE LINK-COUNT FIELD CAN BE `?`. This host answered, for `.htaccess`,
#       `-rw-r--r--    ? 838      836          2838 Dec 14 16:48 …` — the old pattern demanded `\d+`
#       in that position, so the line was NEVER parsed and the file was reported missing FOREVER.
#   (b) THE DIRECTORY LISTING OCCLUDES DOTFILES. `.htaccess` was present at 2838 B but absent from
#       `ls -l <dir>/`, so a directory listing could never show it.
# FIX: accept a non-numeric link count, AND probe any file the listing did not show (or showed at the
# wrong size) BY ITS EXPLICIT PATH before treating it as missing.
LINE = re.compile(r"^([-d])\S*\s+(?:\d+|\?)\s+\S+\s+\S+\s+(\d+)\s+\S+\s+\d+\s+\S+\s+(.+)$")

def remote_sizes():
    """List the remote tree ONE DIRECTORY AT A TIME (this server rejects `ls -lR`)."""
    dirs = sorted({str(pathlib.Path(p).parent) for p in local})
    batch = "".join("ls -l %s/%s\n" % (remote, '' if d == '.' else d + '/') for d in dirs)
    out = run_sftp(batch).stdout
    sizes, cur = {}, None
    for line in out.splitlines():
        s = line.strip()
        if s.startswith("sftp> ls -l "):
            cur = s[len("sftp> ls -l "):].strip().rstrip('/').replace(remote, '').strip('/')
            continue
        m = LINE.match(s)
        if m and m.group(1) == '-' and cur is not None:
            rel = ((cur + '/') if cur and cur != '.' else '') + m.group(3).strip().split('/')[-1]
            sizes[rel.lstrip('/')] = int(m.group(2))
    return sizes

clean = False
def probe_size(rel):
    """ONE file, by its EXPLICIT path — because this host's directory listing occludes dotfiles.
    Returns the remote byte size, or None when it cannot be read. Bounded like every other call."""
    r = run_sftp("ls -l %s/%s\n" % (remote, rel))
    want = rel.split('/')[-1]
    for line in r.stdout.splitlines():
        m = LINE.match(line.strip())
        if m and m.group(1) == '-' and m.group(3).strip().split('/')[-1] == want:
            return int(m.group(2))
    return None

for round_no in range(1, 4):
    sizes = remote_sizes()
    need = sorted((p for p in local if sizes.get(p) != local[p]), key=lambda p: local[p])
    # §R55 DEFECT FIX — a file the listing NEVER SHOWED (a dotfile is occluded on this host) is probed
    # by its explicit path before it is called missing; a file that WAS seen at the wrong size stays a
    # genuine mismatch (and is re-sent). This keeps the extra probes to the (few) unseen files.
    filtered = []
    for p in need:
        if sizes.get(p) is None:
            if probe_size(p) != local[p]:
                filtered.append(p)
        else:
            filtered.append(p)
    need = filtered
    print(f"[audit] round {round_no}: local {len(local)} · seen remotely {len(sizes)} · to fix {len(need)}")
    if not need:
        clean = True
        print("[audit] MISMATCHES: 0 — every file is remote with the same byte size")
        # §RELEASE SAFETY — record the remote size map so the index.html REFERENCED-FILES guard can
        # run against the SAME evidence, immediately before index.html is allowed to replace the old one.
        try:
            pathlib.Path(sizes_path).write_text(json.dumps(sizes))
        except Exception as e:
            print("[audit] could not write the remote size map:", e)
        break
    print("[audit] re-sending the smallest files first, e.g.", need[:4])
    for i in range(0, len(need), 40):
        batch = "".join(f"put dist/{p} {remote}/{p}\n" for p in need[i:i + 40])
        run_sftp(batch)
        time.sleep(4)
if not clean:
    print("[audit] MISMATCHES REMAIN after 3 rounds — the release is NOT complete; index.html is NOT replaced")
    raise SystemExit(3)
PY

# §RELEASE SAFETY (2026-12-14) — THE REFERENCED-FILES GATE. Uploading `index.html` is the
# switch-over: from that moment the browser is told to fetch the bundle it names. If ANY file
# `index.html` references is not yet on the server (or is the wrong size), replacing it shows a
# BROKEN site. This step reads the very map the audit just proved complete and refuses to go on
# unless every referenced asset is present and the right size. It is the ONE thing that makes
# "index.html can never go live before the files it references are on the server" true by
# construction rather than by hope.
echo "[$LABEL] 7/7 verifying every file index.html REFERENCES is present and complete (index.html stays LAST)…"
node scripts/audit-index-refs.mjs dist "$SIZES" || {
  echo "[$LABEL] REFUSING to replace index.html — a file it references is missing or the wrong size."
  echo "[$LABEL] the OLD build stays live. Fix the upload and release again."
  exit 1
}

echo "[$LABEL] putting index.html in place LAST (the switch-over point)…"
printf 'put dist/index.html %s/index.html\n' "$REMOTE" > "$BATCH"
for attempt in 1 2 3 4 5 6; do
  if sftp_run "$BATCH" > /tmp/mrc-app-sftp.log 2>&1; then
    echo "[$LABEL] index.html uploaded (attempt $attempt) — the release is now visible"; break
  fi
  wait_s=$((attempt * 20)); echo "[$LABEL] attempt $attempt failed — backing off ${wait_s}s"; sleep "$wait_s"
  [ "$attempt" = "6" ] && { echo "[$LABEL] index.html could NOT be replaced — the OLD build stays live"; exit 1; }
done
echo "[$LABEL] release finished."

