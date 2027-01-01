const DEFAULT_MAX_CLIENTS = 10000;

function createRateLimiter({
  windowMs,
  max,
  keyGenerator = (req) => req.ip || req.socket.remoteAddress || 'unknown',
  maxClients = DEFAULT_MAX_CLIENTS,
  now = Date.now,
  message = 'Too many requests. Please try again later.',
} = {}) {
  if (!Number.isFinite(windowMs) || windowMs <= 0) {
    throw new RangeError('Rate-limit window must be a positive number');
  }
  if (!Number.isInteger(max) || max < 1) {
    throw new RangeError('Rate limit must be a positive integer');
  }
  if (!Number.isInteger(maxClients) || maxClients < 1) {
    throw new RangeError('Maximum rate-limit clients must be a positive integer');
  }

  const clients = new Map();

  return function rateLimit(req, res, next) {
    const currentTime = now();
    const key = String(keyGenerator(req));
    let entry = clients.get(key);

    if (!entry || entry.resetAt <= currentTime) {
      entry = { count: 0, resetAt: currentTime + windowMs };
      clients.set(key, entry);
    }

    entry.count += 1;
    if (clients.size > maxClients) {
      for (const [clientKey, clientEntry] of clients) {
        if (clientEntry.resetAt <= currentTime) clients.delete(clientKey);
      }
      while (clients.size > maxClients) {
        clients.delete(clients.keys().next().value);
      }
    }

    const remaining = Math.max(0, max - entry.count);
    const resetSeconds = Math.max(1, Math.ceil((entry.resetAt - currentTime) / 1000));
    res.set('RateLimit-Limit', String(max));
    res.set('RateLimit-Remaining', String(remaining));
    res.set('RateLimit-Reset', String(resetSeconds));

    if (entry.count > max) {
      res.set('Retry-After', String(resetSeconds));
      return res.status(429).json({
        status: 'error',
        code: 'RATE_LIMITED',
        message,
      });
    }

    return next();
  };
}

module.exports = { createRateLimiter };
