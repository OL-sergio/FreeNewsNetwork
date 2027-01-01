# PostgreSQL migration release checklist

Production migrations are manual deployment steps; the application does not
apply SQL automatically. Review each migration and its preflight against a
restored staging copy before production.

## Applying migrations

1. Take and verify a pre-change backup:

   ```sh
   pg_dump --format=custom --file=free-news-network-pre-migrations.dump "$DATABASE_URL"
   pg_restore --list free-news-network-pre-migrations.dump
   ```

2. Run `_PostgreSQL/migrations/001_expand_favorites_for_articles.preflight.sql`
   against the target database. Stop if it reports values exceeding the new
   column limits; do not truncate saved user data to force the migration.
3. Apply the reviewed migrations atomically and stop on the first SQL error:

   ```sh
   psql "$DATABASE_URL" --set ON_ERROR_STOP=1 --single-transaction \
     --file=_PostgreSQL/migrations/001_expand_favorites_for_articles.sql
   psql "$DATABASE_URL" --set ON_ERROR_STOP=1 --single-transaction \
     --file=_PostgreSQL/migrations/002_login_attempt_lockout.sql
   ```

4. Verify the expected columns, tables, and indexes, then run application
   regression tests and health checks before routing production traffic.

Migration 002 creates the persistent sign-in lockout table. Apply it before
deploying the backend version that uses the five-failure, five-minute lockout.

## Rollback and staged release

The migration is repeatable, but production rollback is a restore operation:
restore the verified pre-migration dump to a separate database, validate it,
then switch the application connection target during a maintenance window.
Do not use `pg_restore --clean` against the live database as an ad hoc rollback.
Keep the original database and backup until application health and saved
article reads/writes are confirmed.

Deploy first to a staging environment using a recent production-like backup.
After production cutover, monitor authentication failures, HTTP 5xx/429 rates,
PostgreSQL pool waiting connections, refresh-session cleanup counts, and
NewsAPI error/latency logs. Roll back by switching to the validated restored
database if data compatibility or health checks fail.
