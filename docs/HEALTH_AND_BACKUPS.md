# Wedding Database Health + Encrypted Weekly Database Backups

This is a **database-only** automation plan. Wedding photos and Cloudinary are **not backed up** by this workflow, at the user's request. No Cloudinary API credentials are needed. It does not change the website's UI, invitations, photos, guest PIN logic, or Vercel deployment.

**Status:** Draft PR; automation is NOT ACTIVE until the PR is merged into `main`, GitHub Actions is enabled, and successful manual runs are verified.

## 1. Schedule (Asia/Manila, UTC+8)

- Database health check: every 6 hours at 04:17, 10:17, 16:17, and 22:17.
- Encrypted database backup: every Sunday at 09:43.
- Both jobs support a manual **Run workflow** from GitHub Actions.
- GitHub scheduled runs can be delayed or skipped. Health checks do **not guarantee** prevention of Supabase Free inactivity pausing.

## 2. Four required GitHub Actions repository secrets

Open the private GitHub repository > Settings > Secrets and variables > Actions > New repository secret.

| Secret | Where to find it |
|---|---|
| `WEDDING_SUPABASE_URL` | Supabase project URL in Project Settings |
| `WEDDING_SUPABASE_SERVICE_ROLE_KEY` | Server-side Supabase service-role secret (privileged; never expose in client apps) |
| `WEDDING_SUPABASE_DB_URL` | Supabase Connect > session-pooler PostgreSQL URI with the database password URL-encoded |
| `WEDDING_BACKUP_AGE_RECIPIENT` | Public age recipient beginning `age1...`, derived from the matching offline private key |

**No `WEDDING_CLOUDINARY_*` secrets are required.**

Keep the private `AGE-SECRET-KEY-...` outside GitHub and outside chat. Preserve an encrypted offline or separately stored copy of the private key and the passphrase in a password manager. Anyone who loses the private key cannot restore these database archives. The public recipient in GitHub must match that private key.

Also securely preserve existing Vercel PIN secrets `PIN_ENCRYPTION_KEY_HEX` and `PIN_PEPPER_HEX` separately; without them, restored encrypted/hashed guest PIN credentials will not work as expected.

## 3. Database backup contents and exclusions

`scripts/backup_wedding_database.sh` uses Supabase CLI to export the application's `public` schema and data, writes SHA-256 checksums and a restore README, compresses them into a tarball, and encrypts with `age` before GitHub artifact upload.

Includes:
- `public` schema and application guest data, potentially including sensitive personal information and PIN-related protected values.
- `schema.sql`, `data.sql`, `SHA256SUMS`, `RESTORE_README.txt`.

Does **not** include:
- Cloudinary photos, videos, or other media (user explicitly opted out).
- Supabase Auth users, managed `auth` or `storage` schemas.
- Vercel environment variables or separately managed PIN encryption/pepper secrets.

Restore into a **separate test Supabase project**, not over live production. Admin account recovery and secret restoration require independent steps. This is not a full, one-click project backup.

## 4. Activate and test (only when approved)

1. Verify the four GitHub Actions secret names are configured (never reveal their values).
2. Review and explicitly approve merging the draft PR into `main`. Scheduled workflows only run from the default branch.
3. GitHub > Actions > **Wedding database health check** > **Run workflow**; confirm the read-only request succeeds.
4. GitHub > Actions > **Weekly encrypted wedding backups** > **Run workflow**; confirm the **database** job succeeds and a `wedding-db-<run-id>` artifact exists.
5. Download the `.age` archive and decrypt **locally on a trusted machine** using the matching private key, e.g. `age -d -i wedding-backup-key.txt -o restored.tar.gz encrypted-backup.age`. Never upload the private key to GitHub.
6. Extract the archive, verify `sha256sum -c SHA256SUMS`, and test restoration in a **separate non-production** project.
7. Configure failed-run notifications and periodically verify recent runs and copies of backups.

GitHub Actions artifact retention is configured for 90 days or a lower repository-policy limit. Archives **expire**; regularly store encrypted backups in a second independent secure location. GitHub Actions storage and billing limits may apply.

## Troubleshooting and security

- HTTP 401/403 on health check: check service-role key and project URL.
- Missing `wedding_content_revision`: apply `supabase/005_live_content_updates.sql` if not yet deployed.
- Connection error on backup: verify DB pooler URI, database password and URL encoding, project status, and network connectivity.
- Missing database archive: review Actions run logs; the job may have failed before upload.
- GitHub cron not firing: verify workflows are merged to `main` and Actions are enabled.
- GitHub-hosted runners temporarily process plaintext SQL until encryption; treat repo write permissions, Actions configuration, and secret access as highly privileged.
- Automation cannot guarantee that Supabase Free never pauses.
