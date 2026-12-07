const assert = require('node:assert/strict');
const { test } = require('node:test');

const { createApp } = require('../server');

async function listen(app) {
  const server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });

  return {
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    }),
  };
}

test('health endpoint confirms the database query succeeds', async () => {
  const statements = [];
  const server = await listen(createApp({
    query: async (statement) => statements.push(statement),
  }));

  try {
    const response = await fetch(`${server.baseUrl}/health`);

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      status: 'ok',
      database: 'connected',
    });
    assert.deepEqual(statements, ['SELECT 1']);
  } finally {
    await server.close();
  }
});

test('health endpoint reports unavailable when the database query fails', async () => {
  const server = await listen(createApp({
    query: async () => {
      throw new Error('Database unavailable');
    },
  }));

  try {
    const response = await fetch(`${server.baseUrl}/health`);

    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), {
      status: 'error',
      database: 'disconnected',
    });
  } finally {
    await server.close();
  }
});
