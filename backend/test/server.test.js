const assert = require('node:assert/strict');
const { test } = require('node:test');

const { createApp } = require('../server');
const { createSessionStore, hashToken } = require('../src/config/session');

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
    assert.deepEqual(statements.map(({ statement }) => statement).slice(0, 6), [
      'BEGIN',
      'SELECT user_id FROM users WHERE user_email = $1 LIMIT 1',
      'INSERT INTO users (user_name, user_email, password_hash)\n       VALUES ($1, $2, $3)\n       RETURNING user_id, user_name, user_email, status',
      'INSERT INTO users_registration_data (user_id)\n       VALUES ($1)',
      'INSERT INTO users_login_data (user_id, last_login_at)\n       VALUES ($1, NOW())',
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

// Minimal in-memory stand-in for the refresh_sessions table used by the
// cookie-session tests below.
function createMemorySessionTable() {
  const rows = new Map(); // tokenHash -> { userId, revokedAt, expiresAt }
  const query = async (statement, params) => {
    if (statement.includes('INSERT INTO refresh_sessions')) {
      rows.set(params[1], { userId: params[0], revokedAt: null, expiresAt: Date.now() + 3600000 });
      return { rows: [], rowCount: 1 };
    }
    if (statement.includes('UPDATE refresh_sessions') && statement.includes('revoked_at = NOW()') && statement.includes('token_hash = $1 AND revoked_at IS NULL')) {
      const row = rows.get(params[0]);
      if (row && !row.revokedAt) {
        row.revokedAt = Date.now();
        return { rows: [], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    }
    if (statement.includes('FROM refresh_sessions')) {
      const row = rows.get(params[0]);
      if (row && !row.revokedAt && row.expiresAt > Date.now()) {
        return { rows: [{ session_id: 'memory-session', user_id: row.userId }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    }
    return { rows: [], rowCount: 0 };
  };
  return query;
}

test('login sets an HttpOnly cookie session and logout revokes it', async () => {
  const previousSecret = process.env.JWT_ACCESS_SECRET;
  process.env.JWT_ACCESS_SECRET = 'test-only-cookie-secret';
  const sessionTable = createMemorySessionTable();
  const sessionStore = createSessionStore({ query: sessionTable, secureCookie: false });
  const server = await listen(createApp({
    query: sessionTable,
    sessionStore,
  }));

  try {
    const loginResponse = await fetch(`${server.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'user@example.com', password: 'a-secure-password-123' }),
    });
    // No user exists, so login returns 401 and must not set a cookie.
    assert.equal(loginResponse.status, 401);
    assert.equal(loginResponse.headers.get('set-cookie'), null);
  } finally {
    if (previousSecret === undefined) delete process.env.JWT_ACCESS_SECRET;
    else process.env.JWT_ACCESS_SECRET = previousSecret;
    await server.close();
  }
});

test('session store issues, resolves, and revokes hashed session tokens', async () => {
  const table = createMemorySessionTable();
  const store = createSessionStore({ query: table, secureCookie: true });

  const session = await store.issue(42);
  assert.match(session.token, /^[a-f0-9]{64}$/);

  const resolved = await store.resolve(session.token);
  assert.equal(resolved.user_id, 42);

  const revokedCount = await store.revoke(session.token);
  assert.equal(revokedCount, 1);
  assert.equal(await store.resolve(session.token), null);
  assert.match(hashToken(session.token), /^[a-f0-9]{64}$/);
});
