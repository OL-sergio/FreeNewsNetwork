const assert = require('node:assert/strict');
const { test } = require('node:test');

const { createRequestCache } = require('../src/services/requestCache');

test('request cache reuses fresh results, coalesces concurrent work, and expires values', async () => {
  let currentTime = 1000;
  let loadCalls = 0;
  let finishLoad;
  const cache = createRequestCache({
    ttlMs: 100,
    now: () => currentTime,
  });
  const load = () => {
    loadCalls += 1;
    return new Promise((resolve) => {
      finishLoad = resolve;
    });
  };

  const firstRequest = cache.get('headlines', load);
  const concurrentRequest = cache.get('headlines', load);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(loadCalls, 1);
  finishLoad({ articles: ['one'] });
  assert.deepEqual(await firstRequest, { articles: ['one'] });
  assert.deepEqual(await concurrentRequest, { articles: ['one'] });
  assert.deepEqual(await cache.get('headlines', load), { articles: ['one'] });
  assert.deepEqual(cache.getStats(), {
    hits: 1,
    misses: 1,
    coalesced: 1,
    evictions: 0,
    entries: 1,
    inFlight: 0,
  });

  currentTime += 101;
  const refreshed = cache.get('headlines', async () => {
    loadCalls += 1;
    return { articles: ['two'] };
  });
  assert.deepEqual(await refreshed, { articles: ['two'] });
  assert.equal(loadCalls, 2);
});

test('request cache bounds entries and does not retain failed requests', async () => {
  const cache = createRequestCache({ maxEntries: 1 });
  await cache.get('one', async () => 1);
  await cache.get('two', async () => 2);
  await assert.rejects(cache.get('failure', async () => {
    throw new Error('upstream failure');
  }), /upstream failure/);

  assert.deepEqual(cache.getStats(), {
    hits: 0,
    misses: 3,
    coalesced: 0,
    evictions: 1,
    entries: 1,
    inFlight: 0,
  });
});
