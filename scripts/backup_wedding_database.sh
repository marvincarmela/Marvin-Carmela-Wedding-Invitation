#!/usr/bin/env bash
# Read-only Supabase dump. Archive remains on a disposable runner and is encrypted
# before it can be uploaded. Requires SUPABASE_DB_URL and AGE_RECIPIENT.
set -euo pipefail
umask 077

if [[ -z "${SUPABASE_DB_URL:-}" || -z "${AGE_RECIPIENT:-}" ]]; then
  echo "Required database backup secrets are missing." >&2
  exit 1
fi
if [[ -z "${RUNNER_TEMP:-}" || -z "${GITHUB_RUN_ID:-}" ]]; then
  echo "Run from GitHub Actions." >&2
  exit 1
fi

work="$(mktemp -d "$RUNNER_TEMP/wedding-dump.XXXXXXXX")"
tarball="$RUNNER_TEMP/wedding-db-plaintext-${GITHUB_RUN_ID}.tar.gz"
cleanup() {
  rm -rf "$work"
  rm -f "$tarball"
}
trap cleanup EXIT

echo "Exporting wedding application schema..."
supabase db dump --db-url "$SUPABASE_DB_URL" --schema public --file "$work/schema.sql"

echo "Exporting wedding application records..."
supabase db dump --db-url "$SUPABASE_DB_URL" --schema public --data-only --use-copy --file "$work/data.sql"

test -s "$work/schema.sql"
test -s "$work/data.sql"

cat > "$work/RESTORE_README.txt" <<'EOF'
This encrypted backup contains the wedding application's public-schema SQL and
records, including encrypted guest PIN credential values and audit data.

It does NOT include the auth.users account identities, external Cloudinary
media, Vercel environment variables, or the PIN_* encryption/pepper keys.
Restore into a NEW Supabase project first, recreate admin Auth users, then
verify application access and the corresponding secret values. Do not publish
the SQL files or restore over live production without a tested recovery plan.
EOF
(
  cd "$work"
  sha256sum schema.sql data.sql > SHA256SUMS
)
tar -czf "$tarball" -C "$work" .
output="$RUNNER_TEMP/wedding-db-${GITHUB_RUN_ID}.age"
age -r "$AGE_RECIPIENT" -o "$output" "$tarball"
test -s "$output"
echo "Encrypted public-schema database archive created. No plaintext backed up to GitHub."
