#!/bin/bash
# §Stage 9 (2026-12-08) — THE PLATFORM'S OWN DEMO DEPLOY.
#
# WHY THIS FILE EXISTS. The platform repo had NO deploy path at all: `scripts/deploy-demo.sh` existed
# only in the homepage (shop-front) repo, and that script uploads the SHOP-FRONT build — which does
# NOT contain the Integrations tab. So the EasyPost card, built and gated here, could not reach
# `demo.mercenta.co.uk`, which serves the PLATFORM. Verified, not assumed: the platform's `dist/`
# contains the Integrations cards (`Printful`, `Sentry`) and the homepage's build contains none of
# them. This is the SAME script name the project convention uses, in the repo that needs it — it is
# not a second, competing deploy mechanism.
#
# DEMO ONLY. It reads `DEMO_FTP_*` and nothing else, so `app.mercenta.co.uk` (APP_FTP_*) and
# `mercenta.co.uk` (MERCENTA_FTP_*) are unreachable from it by construction.
set -e
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

CREDS="$HOME/.config/mercenta/hosting-credentials.env"
[ -f "$CREDS" ] || { echo "MISSING $CREDS — cannot deploy."; exit 1; }
read_env() { grep -m1 "^$1=" "$CREDS" | cut -d= -f2-; }
DEMO_FTP_HOST="$(read_env DEMO_FTP_HOST)"
DEMO_FTP_USER="$(read_env DEMO_FTP_USER)"
DEMO_FTP_PASS="$(read_env DEMO_FTP_PASS)"
DEMO_FTP_PORT="$(read_env DEMO_FTP_PORT)"

echo "Building the platform..."
npm run build

# §Stage 9 (2026-12-08) — THE GUARD FOR THE OUTAGE THIS SCRIPT'S OWN AUTHOR CAUSED.
#
# Two deploys were run at the same time — the homepage's and this one — and BOTH mirror with
# `mirror -R --delete`. Each therefore deleted the files the other had just uploaded, and the demo
# went BLANK: the audit afterwards found 3 of 684 files served correctly. The rule "never run two
# deploys against the demo host concurrently" was written into PROJECT_STATUS.md, but a rule with no
# mechanism is a hope, so the check lives here.
#
# This refuses to start while ANY deploy or lftp transfer is already in flight. It is deliberately
# broad: it matches this script, the homepage's script, and a bare `lftp` — the exact three things
# that were running during the outage.
RUNNING="$(pgrep -fl 'deploy-demo\.sh|repair-deployed-files|audit-deployed-files|lftp' | grep -v "$$" || true)"
if [ -n "$RUNNING" ]; then
  echo "REFUSING TO DEPLOY — another deploy or FTP transfer is already running:"
  echo "$RUNNING" | sed 's/^/  /'
  echo ""
  echo "Two concurrent deploys both use 'mirror -R --delete' and will DELETE EACH OTHER'S FILES."
  echo "That is what blanked demo.mercenta.co.uk on 2026-12-08. Wait for it to finish, then re-run."
  exit 1
fi

echo "Deploying the platform build to demo.mercenta.co.uk ..."
# The FTP password goes into a mode-600 lftp SCRIPT, never onto a command line (the process table is
# world-readable, and the homepage's own script was fixed for exactly this).
LFTP_RC="$(mktemp)"
chmod 600 "$LFTP_RC"
trap 'rm -f "$LFTP_RC"' EXIT
{
  printf 'set ftp:ssl-allow true\n'
  printf 'set ssl:verify-certificate no\n'
  printf 'open -u %s,%s -p %s %s\n' "$DEMO_FTP_USER" "$DEMO_FTP_PASS" "$DEMO_FTP_PORT" "$DEMO_FTP_HOST"
  printf 'mirror -R --delete dist/ .\n'
  printf 'quit\n'
} > "$LFTP_RC"

lftp -f "$LFTP_RC"
echo "Done. Check: https://demo.mercenta.co.uk"
