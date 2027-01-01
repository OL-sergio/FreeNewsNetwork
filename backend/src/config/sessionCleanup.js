const DEFAULT_CLEANUP_INTERVAL_MS = 15 * 60 * 1000;

function startSessionCleanup(
  sessionStore,
  {
    intervalMs = DEFAULT_CLEANUP_INTERVAL_MS,
    initialDelayMs = Math.floor(Math.random() * intervalMs),
    logger = console,
    loginAttemptStore,
  } = {},
) {
  if (!sessionStore || typeof sessionStore.cleanupExpired !== 'function') {
    throw new TypeError('A session store with cleanupExpired() is required');
  }
  if (!Number.isFinite(intervalMs) || intervalMs <= 0) {
    throw new RangeError('Session cleanup interval must be a positive number');
  }
  if (!Number.isFinite(initialDelayMs) || initialDelayMs < 0) {
    throw new RangeError('Session cleanup initial delay must not be negative');
  }

  let stopped = false;
  let timeout;

  async function runCleanup() {
    try {
      const deletedCount = await sessionStore.cleanupExpired();
      if (loginAttemptStore) {
        try {
          const deletedAttempts = await loginAttemptStore.cleanupExpired();
          logger.info(JSON.stringify({
            event: 'login_attempt_cleanup',
            deletedCount: deletedAttempts,
          }));
        } catch (error) {
          logger.error('Login-attempt cleanup failed:', error.message);
        }
      }
      let estimatedSessionRows = null;
      if (sessionStore.getMetrics) {
        try {
          estimatedSessionRows = await sessionStore.getMetrics();
        } catch (error) {
          logger.error('Refresh-session metrics collection failed:', error.message);
        }
      }
      logger.info(JSON.stringify({
        event: 'refresh_session_cleanup',
        deletedCount,
        estimatedSessionRows,
      }));
    } catch (error) {
      logger.error('Refresh-session cleanup failed:', error.message);
    } finally {
      if (!stopped) {
        timeout = setTimeout(runCleanup, intervalMs);
        timeout.unref();
      }
    }
  }

  timeout = setTimeout(runCleanup, initialDelayMs);
  timeout.unref();

  return function stopSessionCleanup() {
    stopped = true;
    clearTimeout(timeout);
  };
}

module.exports = { DEFAULT_CLEANUP_INTERVAL_MS, startSessionCleanup };
