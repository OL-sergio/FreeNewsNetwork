const assert = require('node:assert/strict');
const { test } = require('node:test');
const {
  CLEANUP_BATCH_SIZE,
  ATTEMPT_WINDOW_MS,
  LOCKOUT_DURATION_MS,
  MAX_FAILED_ATTEMPTS,
  createLoginAttemptStore,
  hashEmail,
} = require('../src/services/loginAttemptStore');

test('login lock keys are stable across email case and surrounding whitespace', () => {
  assert.equal(hashEmail(' User@Example.com '), hashEmail('user@example.com'));
  assert.match(hashEmail('user@example.com'), /^[a-f0-9]{64}$/);
});

test('login-attempt store returns lock duration and atomically records bounded failures', async () => {
  const calls = [];
  const store = createLoginAttemptStore({
    query: async (statement, params) => {
      calls.push({ statement, params });
      if (statement.includes('ON CONFLICT')) {
        return {
          rows: [{ failed_attempts: 5, retry_after_ms: '299999' }],
          rowCount: 1,
        };
      }
      if (statement.startsWith('SELECT CASE')) {
        return {
          rows: [{ failed_attempts: 5, retry_after_ms: '1200' }],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 1 };
    },
  });

  assert.deepEqual(await store.getStatus('user@example.com'), {
    locked: true,
    retryAfterMs: 1200,
    failedAttempts: 5,
    remainingAttempts: 0,
  });
  assert.deepEqual(calls[0].params, [hashEmail('user@example.com'), ATTEMPT_WINDOW_MS]);
  assert.match(calls[0].statement, /updated_at < NOW\(\) - \(\$2::double precision/);
  assert.deepEqual(await store.recordFailure('USER@example.com'), {
    locked: true,
    retryAfterMs: 299999,
    failedAttempts: 5,
    remainingAttempts: 0,
  });
  assert.deepEqual(calls[1].params, [
    hashEmail('user@example.com'),
    MAX_FAILED_ATTEMPTS,
    LOCKOUT_DURATION_MS,
    ATTEMPT_WINDOW_MS,
  ]);
  assert.match(calls[1].statement, /ON CONFLICT \(email_hash\) DO UPDATE/);
  assert.match(calls[1].statement, /NOW\(\) \+ \(\$3::double precision \* INTERVAL '1 millisecond'\)/);

  assert.equal(await store.cleanupExpired(), 1);
  assert.deepEqual(calls[2].params, [24 * 60 * 60 * 1000, CLEANUP_BATCH_SIZE]);
  assert.match(calls[2].statement, /FOR UPDATE SKIP LOCKED/);

  await store.clear('user@example.com');
  assert.equal(calls[3].params[0], hashEmail('user@example.com'));
});
