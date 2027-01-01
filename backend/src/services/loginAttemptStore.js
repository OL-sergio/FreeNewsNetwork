const { createHash } = require('node:crypto');

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 5 * 60 * 1000;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_ATTEMPT_RETENTION_MS = 24 * 60 * 60 * 1000;
const CLEANUP_BATCH_SIZE = 500;

function hashEmail(email) {
  return createHash('sha256').update(email.trim().toLowerCase()).digest('hex');
}

function mapLockStatus(row) {
  const retryAfterMs = Math.max(0, Number(row && row.retry_after_ms) || 0);
  const failedAttempts = Number(row && row.failed_attempts) || 0;
  return {
    locked: retryAfterMs > 0,
    retryAfterMs,
    failedAttempts,
    remainingAttempts: Math.max(0, MAX_FAILED_ATTEMPTS - failedAttempts),
  };
}

function createLoginAttemptStore({ query }) {
  async function getStatus(email) {
    const result = await query(
      `SELECT CASE
                WHEN locked_until IS NOT NULL AND locked_until <= NOW() THEN 0
                WHEN updated_at < NOW() - ($2::double precision * INTERVAL '1 millisecond') THEN 0
                ELSE failed_attempts
              END AS failed_attempts,
              GREATEST(0, CEIL(EXTRACT(EPOCH FROM (locked_until - NOW())) * 1000)) AS retry_after_ms
       FROM login_attempts
       WHERE email_hash = $1
       LIMIT 1`,
      [hashEmail(email), ATTEMPT_WINDOW_MS],
    );
    return mapLockStatus(result.rows[0]);
  }

  async function recordFailure(email) {
    const result = await query(
      `INSERT INTO login_attempts (email_hash, failed_attempts, locked_until, updated_at)
       VALUES ($1, 1, NULL, NOW())
       ON CONFLICT (email_hash) DO UPDATE
       SET failed_attempts = CASE
             WHEN login_attempts.locked_until > NOW() THEN login_attempts.failed_attempts
             WHEN login_attempts.locked_until IS NOT NULL THEN 1
             WHEN login_attempts.updated_at < NOW() - ($4::double precision * INTERVAL '1 millisecond') THEN 1
             ELSE login_attempts.failed_attempts + 1
           END,
           locked_until = CASE
             WHEN login_attempts.locked_until > NOW() THEN login_attempts.locked_until
             WHEN login_attempts.locked_until IS NOT NULL THEN NULL
             WHEN login_attempts.updated_at < NOW() - ($4::double precision * INTERVAL '1 millisecond') THEN NULL
             WHEN login_attempts.failed_attempts + 1 >= $2
               THEN NOW() + ($3::double precision * INTERVAL '1 millisecond')
             ELSE NULL
           END,
           updated_at = NOW()
       RETURNING failed_attempts,
                 GREATEST(0, CEIL(EXTRACT(EPOCH FROM (locked_until - NOW())) * 1000)) AS retry_after_ms`,
      [hashEmail(email), MAX_FAILED_ATTEMPTS, LOCKOUT_DURATION_MS, ATTEMPT_WINDOW_MS],
    );
    return mapLockStatus(result.rows[0]);
  }

  async function clear(email) {
    await query('DELETE FROM login_attempts WHERE email_hash = $1', [hashEmail(email)]);
  }

  async function cleanupExpired() {
    const result = await query(
      `WITH stale_attempts AS (
         SELECT email_hash
         FROM login_attempts
         WHERE updated_at < NOW() - ($1::double precision * INTERVAL '1 millisecond')
           AND (locked_until IS NULL OR locked_until <= NOW())
         ORDER BY updated_at
         LIMIT $2
         FOR UPDATE SKIP LOCKED
       )
       DELETE FROM login_attempts AS attempts
       USING stale_attempts
       WHERE attempts.email_hash = stale_attempts.email_hash`,
      [LOGIN_ATTEMPT_RETENTION_MS, CLEANUP_BATCH_SIZE],
    );
    return result.rowCount;
  }

  return { getStatus, recordFailure, clear, cleanupExpired };
}

module.exports = {
  CLEANUP_BATCH_SIZE,
  ATTEMPT_WINDOW_MS,
  LOCKOUT_DURATION_MS,
  LOGIN_ATTEMPT_RETENTION_MS,
  MAX_FAILED_ATTEMPTS,
  createLoginAttemptStore,
  hashEmail,
};
