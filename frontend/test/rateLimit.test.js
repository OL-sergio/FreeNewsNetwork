const assert = require('node:assert/strict');
const { test } = require('node:test');
const express = require('express');

const { createRateLimiter } = require('../src/middleware/rateLimit');

async function listen(app) {
  const server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    }),
  };
}

test('rate limiter returns standard headers, blocks over-limit clients, and separates keys', async () => {
  const app = express();
  let currentTime = 1000;
  app.use(createRateLimiter({
    windowMs: 60000,
    max: 1,
    keyGenerator: (req) => req.get('x-test-client') || 'default',
    now: () => currentTime,
  }));
  app.get('/resource', (req, res) => res.json({ status: 'ok' }));
  const server = await listen(app);

  try {
    const first = await fetch(`${server.url}/resource`, {
      headers: { 'x-test-client': 'client-a' },
    });
    assert.equal(first.status, 200);
    assert.equal(first.headers.get('ratelimit-remaining'), '0');

    const limited = await fetch(`${server.url}/resource`, {
      headers: { 'x-test-client': 'client-a' },
    });
    assert.equal(limited.status, 429);
    assert.equal(limited.headers.get('retry-after'), '60');
    assert.equal((await limited.json()).code, 'RATE_LIMITED');

    const otherClient = await fetch(`${server.url}/resource`, {
      headers: { 'x-test-client': 'client-b' },
    });
    assert.equal(otherClient.status, 200);

    currentTime += 60001;
    const reset = await fetch(`${server.url}/resource`, {
      headers: { 'x-test-client': 'client-a' },
    });
    assert.equal(reset.status, 200);
  } finally {
    await server.close();
  }
});
