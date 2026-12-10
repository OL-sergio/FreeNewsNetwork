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

test('registration validates input before touching the database', async () => {
  let queryCalled = false;
  const server = await listen(createApp({
    query: async () => {
      queryCalled = true;
      return { rows: [] };
    },
  }));

  try {
    const response = await fetch(`${server.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Test User',
        email: 'not-an-email',
        password: 'short',
      }),
    });

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
      status: 'error',
      code: 'VALIDATION_ERROR',
      fields: {
        email: 'A valid email address is required',
        password: 'Password must be between 12 and 128 characters',
      },
    });
    assert.equal(queryCalled, false);
  } finally {
    await server.close();
  }
});

test('registration creates normalized user data and returns a JWT', async () => {
  const previousSecret = process.env.JWT_ACCESS_SECRET;
  process.env.JWT_ACCESS_SECRET = 'test-only-registration-secret';
  const statements = [];
  const query = async (statement, params) => {
    statements.push({ statement, params });
    if (statement.startsWith('SELECT user_id')) return { rows: [] };
    if (statement.startsWith('INSERT INTO users')) {
      return {
        rows: [{
          user_id: 7,
          user_name: 'Test User',
          user_email: 'user@example.com',
          status: 'active',
        }],
      };
    }
    return { rows: [] };
  };
  const server = await listen(createApp({
    query,
    transaction: async (work) => {
      statements.push({ statement: 'BEGIN' });
      const result = await work(query);
      statements.push({ statement: 'COMMIT' });
      return result;
    },
  }));

  try {
    const response = await fetch(`${server.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: ' Test User ',
        email: ' USER@Example.COM ',
        password: 'a-secure-password-123',
      }),
    });
    const body = await response.json();

    assert.equal(response.status, 201);
    assert.equal(body.status, 'ok');
    assert.equal(body.user.user_id, 7);
    assert.equal(body.user.password_hash, undefined);
    assert.equal(typeof body.accessToken, 'string');
    assert.match(body.accessToken, /^[^\.]+\.[^\.]+\.[^\.]+$/);
    assert.deepEqual(statements.map(({ statement }) => statement), [
      'BEGIN',
      'SELECT user_id FROM users WHERE user_email = $1 LIMIT 1',
      'INSERT INTO users (user_name, user_email, password_hash)\n       VALUES ($1, $2, $3)\n       RETURNING user_id, user_name, user_email, status',
      'INSERT INTO users_registration_data (user_id)\n       VALUES ($1)',
      'COMMIT',
    ]);
    assert.deepEqual(statements[1].params, ['user@example.com']);
    assert.equal(statements[2].params[0], 'Test User');
    assert.equal(statements[2].params[1], 'user@example.com');
    assert.notEqual(statements[2].params[2], 'a-secure-password-123');
  } finally {
    if (previousSecret === undefined) delete process.env.JWT_ACCESS_SECRET;
    else process.env.JWT_ACCESS_SECRET = previousSecret;
    await server.close();
  }
});
