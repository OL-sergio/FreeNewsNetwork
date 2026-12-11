const crypto = require('node:crypto');

const DEFAULT_COOKIE_NAME = 'fnn_session';
const DEFAULT_TTL_SECONDS = 60 * 60 * 12; // 12 hours
const MAX_SESSIONS_PER_USER = 10;

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function newSessionToken() {
  return crypto.randomBytes(32).toString('hex');
}

function parseCookieHeader(header) {
  const cookies = {};
  if (!header) return cookies;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    const name = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (name) {
      try {
        cookies[name] = decodeURIComponent(value);
      } catch {
        cookies[name] = value;
      }
    }
  }
  return cookies;
}

function sessionCookieOptions({ secure, ttlSeconds }) {
  return {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: Math.round(ttlSeconds * 1000),
  };
}

// Creates a cookie-backed session store backed by the refresh_sessions table.
// Only the SHA-256 hash of each token is persisted; the raw token lives only
// in the HttpOnly browser cookie, per the project security guidelines.
function createSessionStore({ query, cookieName, ttlSeconds, secureCookie }) {
  const name = cookieName || DEFAULT_COOKIE_NAME;
  const ttl = Number(ttlSeconds) > 0 ? Number(ttlSeconds) : DEFAULT_TTL_SECONDS;
  const secure = Boolean(secureCookie);

  async function issue(userId, existingQuery) {
    const run = existingQuery || query;
    const token = newSessionToken();
    const tokenHash = hashToken(token);
    const familyId = crypto.randomUUID();

    await run(
      `INSERT INTO refresh_sessions (session_id, user_id, token_hash, token_family_id, expires_at)
       VALUES (gen_random_uuid(), $1, $2, $3, NOW() + ($4 || ' seconds')::interval)`,
      [userId, tokenHash, familyId, String(ttl)],
    );

    // Bound stored sessions per user: revoke the oldest ones beyond the limit.
    await run(
      `UPDATE refresh_sessions
       SET revoked_at = NOW()
       WHERE user_id = $1
         AND revoked_at IS NULL
         AND session_id NOT IN (
           SELECT session_id FROM refresh_sessions
           WHERE user_id = $1 AND revoked_at IS NULL AND expires_at > NOW()
           ORDER BY created_at DESC
           LIMIT ${MAX_SESSIONS_PER_USER}
         )`,
      [userId],
    );

    return { token, tokenHash, familyId };
  }

  async function resolve(token) {
    if (!token) return null;
    const result = await query(
      `SELECT rs.session_id, rs.user_id
       FROM refresh_sessions rs
       WHERE rs.token_hash = $1
         AND rs.revoked_at IS NULL
         AND rs.expires_at > NOW()
       LIMIT 1`,
      [hashToken(token)],
    );
    return result.rows[0] || null;
  }

  async function revoke(token) {
    if (!token) return 0;
    const result = await query(
      `UPDATE refresh_sessions
       SET revoked_at = NOW()
       WHERE token_hash = $1 AND revoked_at IS NULL`,
      [hashToken(token)],
    );
    return result.rowCount;
  }

  async function revokeFamily(familyId) {
    const result = await query(
      `UPDATE refresh_sessions
       SET revoked_at = NOW()
       WHERE token_family_id = $1 AND revoked_at IS NULL`,
      [familyId],
    );
    return result.rowCount;
  }

  return {
    cookieName: name,
    secure,
    ttlSeconds: ttl,
    cookieOptions: () => sessionCookieOptions({ secure, ttlSeconds: ttl }),
    issue,
    resolve,
    revoke,
    revokeFamily,
  };
}

module.exports = {
  DEFAULT_COOKIE_NAME,
  DEFAULT_TTL_SECONDS,
  MAX_SESSIONS_PER_USER,
  createSessionStore,
  hashToken,
  parseCookieHeader,
  sessionCookieOptions,
};