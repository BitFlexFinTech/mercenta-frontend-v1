#!/bin/bash
set -e
# §deploy-blocker fix — the app repo's OWN deploy script (ported from the
# working home-repo uploader). Build the site, then mirror the built files
# straight to demo.mercenta.co.uk via lftp (no manual unzip). Credentials
# come from .env.deploy (gitignored); the password goes into a mode-600
# lftp script file so it never shows in `ps`.
echo "Building..."
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"
npm run build

if [ ! -f .env.deploy ]; then
  echo "ERROR: .env.deploy not found in $PROJECT_ROOT"
  exit 1
fi

echo "Deploying..."
NAMECHEAP_FTP_HOST=$(grep '^NAMECHEAP_FTP_HOST=' .env.deploy | cut -d= -f2-)
NAMECHEAP_FTP_USER=$(grep '^NAMECHEAP_FTP_USER=' .env.deploy | cut -d= -f2-)
NAMECHEAP_FTP_PASS=$(grep '^NAMECHEAP_FTP_PASS=' .env.deploy | cut -d= -f2-)
NAMECHEAP_FTP_PORT=$(grep '^NAMECHEAP_FTP_PORT=' .env.deploy | cut -d= -f2-)

if [ -z "$NAMECHEAP_FTP_HOST" ] || [ -z "$NAMECHEAP_FTP_USER" ] || [ -z "$NAMECHEAP_FTP_PASS" ]; then
  echo "ERROR: NAMECHEAP_FTP_HOST/USER/PASS missing in .env.deploy"
  exit 1
fi

LFTP_RC="$(mktemp)"
chmod 600 "$LFTP_RC"
trap 'rm -f "$LFTP_RC"' EXIT
{
  printf 'set ftp:ssl-allow true\n'
  printf 'set ssl:verify-certificate no\n'
  printf 'open -u %s,%s -p %s %s\n' "$NAMECHEAP_FTP_USER" "$NAMECHEAP_FTP_PASS" "$NAMECHEAP_FTP_PORT" "$NAMECHEAP_FTP_HOST"
  printf 'mirror -R --delete dist/ .\n'
  printf 'quit\n'
} > "$LFTP_RC"

lftp -f "$LFTP_RC"
echo "Done. Check: https://demo.mercenta.co.uk"
