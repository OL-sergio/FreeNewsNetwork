function createRequestCache({
  ttlMs = 60000,
  maxEntries = 100,
  now = Date.now,
  onEvent = () => {},
} = {}) {
  if (!Number.isFinite(ttlMs) || ttlMs <= 0) {
    throw new RangeError('Cache TTL must be a positive number');
  }
  if (!Number.isInteger(maxEntries) || maxEntries < 1) {
    throw new RangeError('Cache entry limit must be a positive integer');
  }

  const entries = new Map();
  const inFlight = new Map();
  const stats = { hits: 0, misses: 0, coalesced: 0, evictions: 0 };

  async function get(key, load) {
    const cached = entries.get(key);
    if (cached && cached.expiresAt > now()) {
      stats.hits += 1;
      entries.delete(key);
      entries.set(key, cached);
      onEvent('hit');
      return cached.value;
    }
    if (cached) entries.delete(key);

    if (inFlight.has(key)) {
      stats.coalesced += 1;
      onEvent('coalesced');
      return inFlight.get(key);
    }

    stats.misses += 1;
    onEvent('miss');
    const request = Promise.resolve().then(load);
    inFlight.set(key, request);

    try {
      const value = await request;
      entries.set(key, { value, expiresAt: now() + ttlMs });
      while (entries.size > maxEntries) {
        entries.delete(entries.keys().next().value);
        stats.evictions += 1;
        onEvent('eviction');
      }
      return value;
    } finally {
      inFlight.delete(key);
    }
  }

  return {
    get,
    getStats: () => ({ ...stats, entries: entries.size, inFlight: inFlight.size }),
  };
}

module.exports = { createRequestCache };
