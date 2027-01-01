# Backend

The backend connects to PostgreSQL using the `pg` connection pool. Create the
`free-news-network` database, copy `.env.example` to `.env`, and set the
connection details for your PostgreSQL server. You can provide either a
`DATABASE_URL` or the individual `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`,
and `PGPASSWORD` variables. Set `PGSSLMODE=require` if your database provider
requires SSL.

Install dependencies and start the API from this directory:

```sh
npm install
npm start
```

The server checks the database before it starts listening on port `5000`
(configurable with `PORT`). `GET /health` runs a database query and responds
with `200` when PostgreSQL is available or `503` when it is not.

Set `JWT_ACCESS_SECRET` to a unique, randomly generated value of at least 32
bytes before starting the backend. Startup rejects missing, short, or obvious
placeholder secrets. For example, generate a value with
`node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
Keep it in deployment secret storage, never source control. When rotating it,
replace the deployed value and restart the backend; existing access tokens
signed with the previous secret will no longer be accepted.

Registration returns the same generic response for newly created and existing
email addresses. Users must sign in after submitting; the response does not
create an authenticated session or disclose account-existence details.

`users_login_data` is optional for each user and records only a successful
login. Registration does not create a login timestamp. The first successful
login creates the row, and later successful logins update it; failed logins
leave it unchanged. Existing accounts without a login row are supported, so
there is no backfill using fabricated timestamps.

Saved articles are returned in cursor pages of 20 by default, with a maximum
page size of 50. The API response includes `pagination.hasMore` and
`pagination.nextCursor`; request later pages with `?cursor=<nextCursor>&limit=20`.
NewsAPI results use a process-local cache with a 60-second TTL and bounded
capacity, including request coalescing for concurrent identical requests.

Passwords must contain at least 12 characters and no more than 72 UTF-8 bytes.
The byte limit is required by bcrypt; bytes beyond that boundary would otherwise
be ignored during password hashing and comparison.
For accounts created before this limit was enforced, bcrypt may have ignored
password bytes after the first 72. An affected account may need to sign in using
the effective first 72 bytes; add a password-reset flow before migrating or
changing the password-hashing scheme.

Sign-in is locked for five minutes after five failed password attempts within
15 minutes for the same normalized email address. The lock is stored in PostgreSQL, so it applies
across backend restarts and replicas. Apply
`_PostgreSQL/migrations/002_login_attempt_lockout.sql` before deploying this
behavior. The login form shows a live countdown; the backend remains the source
of truth and rejects sign-in until the lock expires. Since the limit is per
email, also use edge-level IP limits to reduce the risk of someone deliberately
locking another user's account.

The frontend applies per-IP limits of 60 news API requests and 120 saved-article
API requests per 15 minutes. The backend separately limits authenticated saved
article operations per account. These stores and the news cache are in-memory
and process-local; configure a shared store/cache before running multiple
replicas if consistent cross-replica limits or cache hits are required. When
the frontend is behind a reverse proxy, set `TRUST_PROXY_HOPS` to the exact
number of trusted proxy hops so IP-based limits use the client address. It is
zero by default and must not be set to a broad trust value.

API request duration/status, NewsAPI latency and cache outcomes, favorite-list
latency, and periodic refresh-session cleanup/estimated row counts are emitted
as structured JSON logs. Backend `/health` reports PostgreSQL pool total, idle,
and waiting connections. Both HTTP servers use request/header timeouts and
graceful shutdown; the backend closes its PostgreSQL pool after draining HTTP
requests.

For an existing database, run the migration preflight and then apply the
versioned migration from the repository root:

```sh
psql "$DATABASE_URL" --set ON_ERROR_STOP=1 \
  --file=_PostgreSQL/migrations/001_expand_favorites_for_articles.preflight.sql
psql "$DATABASE_URL" --set ON_ERROR_STOP=1 --single-transaction \
  --file=_PostgreSQL/migrations/001_expand_favorites_for_articles.sql
psql "$DATABASE_URL" --set ON_ERROR_STOP=1 --single-transaction \
  --file=_PostgreSQL/migrations/002_login_attempt_lockout.sql
```

The first migration expands the existing favorites tables to store article
data. The second creates persistent sign-in lockout state; apply it before
deploying the corresponding backend version.
Review the backup, staging, rollback, and monitoring requirements in
[`_PostgreSQL/migrations/README.md`](../_PostgreSQL/migrations/README.md)
before applying it to a production database.
