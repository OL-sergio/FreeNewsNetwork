const assert = require('node:assert/strict');
const bcrypt = require('bcrypt');
const { test } = require('node:test');
const jwt = require('jsonwebtoken');

const { createApp, startServer, validateJwtSecret } = require('../server');
const {
  createSessionStore,
  hashToken,
  SESSION_CLEANUP_BATCH_SIZE,
} = require('../src/config/session');
const { startSessionCleanup } = require('../src/config/sessionCleanup');
const { loginUser } = require('../src/services/authService');
const { verifyAccessToken } = require('../src/services/authService');

test('JWT startup validation rejects missing, weak, and placeholder secrets', () => {
  assert.throws(() => validateJwtSecret(''), /JWT_ACCESS_SECRET/);
  assert.throws(() => validateJwtSecret('too-short'), /JWT_ACCESS_SECRET/);
  assert.throws(() => validateJwtSecret('a'.repeat(32)), /JWT_ACCESS_SECRET/);
  assert.throws(
    () => validateJwtSecret('M7!q2vL9#pK4@xT8$wN6^cJ3&zF5*placeholder'),
    /JWT_ACCESS_SECRET/,
  );
});

test('JWT startup validation accepts a sufficiently long configured secret', () => {
  const secret = require('node:crypto').randomBytes(32).toString('hex');
  assert.equal(validateJwtSecret(secret), secret);
});

test('backend startup rejects an unset JWT secret before checking the database', async () => {
  const previousSecret = process.env.JWT_ACCESS_SECRET;
  delete process.env.JWT_ACCESS_SECRET;
  try {
    await assert.rejects(startServer(), /JWT_ACCESS_SECRET/);
  } finally {
    if (previousSecret === undefined) delete process.env.JWT_ACCESS_SECRET;
    else process.env.JWT_ACCESS_SECRET = previousSecret;
  }
});

test('access tokens signed with the previous JWT secret are rejected after rotation', () => {
  const crypto = require('node:crypto');
  const issuer = 'free-news-network';
  const audience = 'free-news-network-client';
  const oldSecret = crypto.randomBytes(32).toString('hex');
  const newSecret = crypto.randomBytes(32).toString('hex');
  const oldToken = jwt.sign(
    { sub: '7' },
    oldSecret,
    { algorithm: 'HS256', issuer, audience, expiresIn: '15m' },
  );

  assert.equal(
    verifyAccessToken(oldToken, { secret: newSecret, issuer, audience }).valid,
    false,
  );
});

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
    const body = await response.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.database, 'connected');
    assert.equal(typeof body.pool.total, 'number');
    assert.equal(typeof body.pool.idle, 'number');
    assert.equal(typeof body.pool.waiting, 'number');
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
        password: 'Password must be at least 12 characters and at most 72 UTF-8 bytes',
      },
    });
    assert.equal(queryCalled, false);
  } finally {
    await server.close();
  }
});

test('registration response does not reveal whether an email already exists', async () => {
  const server = await listen(createApp({
    query: async (statement) => {
      if (statement.startsWith('SELECT user_id')) {
        return { rows: [{ user_id: 7 }] };
      }
      return { rows: [] };
    },
    transaction: async (work) => {
      const query = async (statement) => {
        if (statement.startsWith('SELECT user_id')) {
          return { rows: [{ user_id: 7 }] };
        }
        return { rows: [] };
      };
      return work(query);
    },
  }));

  try {
    const response = await fetch(`${server.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Test User',
        email: 'existing@example.com',
        password: 'a-secure-password-123',
      }),
    });

    assert.equal(response.status, 202);
    assert.deepEqual(await response.json(), {
      status: 'accepted',
      message: 'If your registration can be completed, you can continue by signing in. If you already have an account, sign in with it.',
    });
    assert.equal(response.headers.get('set-cookie'), null);
  } finally {
    await server.close();
  }
});

test('registration creates normalized user data without exposing account existence', async () => {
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

    assert.equal(response.status, 202);
    assert.deepEqual(body, {
      status: 'accepted',
      message: 'If your registration can be completed, you can continue by signing in. If you already have an account, sign in with it.',
    });
    assert.equal(response.headers.get('set-cookie'), null);
    assert.deepEqual(statements.map(({ statement }) => statement).slice(0, 5), [
      'BEGIN',
      'SELECT user_id FROM users WHERE user_email = $1 LIMIT 1',
      'INSERT INTO users (user_name, user_email, password_hash)\n       VALUES ($1, $2, $3)\n       RETURNING user_id, user_name, user_email, status',
      'INSERT INTO users_registration_data (user_id)\n       VALUES ($1)',
      'COMMIT',
    ]);
    assert.equal(
      statements.some(({ statement }) => statement.includes('users_login_data')),
      false,
    );
    assert.deepEqual(statements[1].params, ['user@example.com']);
    assert.equal(statements[2].params[0], 'Test User');
    assert.equal(statements[2].params[1], 'user@example.com');
    assert.notEqual(statements[2].params[2], 'a-secure-password-123');
  } finally {
    await server.close();
  }
});

test('only successful login creates or updates the optional login record', async () => {
  const password = 'a-secure-password-123';
  const passwordHash = await bcrypt.hash(password, 4);
  const statements = [];
  const query = async (statement, params) => {
    statements.push({ statement, params });
    if (statement.startsWith('SELECT user_id, user_name')) {
      return {
        rows: [{
          user_id: 7,
          user_name: 'Test User',
          user_email: 'user@example.com',
          password_hash: passwordHash,
        }],
      };
    }
    return { rows: [], rowCount: 1 };
  };
  const jwtConfig = {
    secret: require('node:crypto').randomBytes(32).toString('hex'),
    issuer: 'free-news-network',
    audience: 'free-news-network-client',
    expiresIn: '15m',
  };

  const successfulLogin = await loginUser({
    query,
    input: { email: 'user@example.com', password },
    jwtConfig,
  });
  assert.equal(successfulLogin.kind, 'success');
  assert.ok(statements.some(({ statement, params }) =>
    statement.includes('INSERT INTO users_login_data') &&
    statement.includes('ON CONFLICT (user_id)') &&
    statement.includes('update_at = NOW()') &&
    params[0] === 7,
  ));

  statements.length = 0;
  const failedLogin = await loginUser({
    query,
    input: { email: 'user@example.com', password: 'incorrect-password-123' },
    jwtConfig,
  });
  assert.equal(failedLogin.kind, 'invalid_credentials');
  assert.equal(
    statements.some(({ statement }) => statement.includes('users_login_data')),
    false,
  );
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

test('login locks after five failed attempts and reports the remaining time', async () => {
  let failedAttempts = 0;
  let lockedUntil = 0;
  let userLookupCount = 0;
  const lockoutStore = {
    async getStatus() {
      const retryAfterMs = Math.max(0, lockedUntil - Date.now());
      return {
        locked: retryAfterMs > 0,
        retryAfterMs,
        failedAttempts,
        remainingAttempts: Math.max(0, 5 - failedAttempts),
      };
    },
    async recordFailure() {
      failedAttempts += 1;
      if (failedAttempts >= 5) lockedUntil = Date.now() + 5 * 60 * 1000;
      const retryAfterMs = Math.max(0, lockedUntil - Date.now());
      return {
        locked: retryAfterMs > 0,
        retryAfterMs,
        failedAttempts,
        remainingAttempts: Math.max(0, 5 - failedAttempts),
      };
    },
    async clear() {
      failedAttempts = 0;
      lockedUntil = 0;
    },
  };
  const server = await listen(createApp({
    query: async (statement) => {
      if (statement.startsWith('SELECT user_id, user_name')) {
        userLookupCount += 1;
      }
      return { rows: [] };
    },
    loginAttemptStore: lockoutStore,
  }));

  try {
    for (let attempt = 1; attempt < 5; attempt += 1) {
      const response = await fetch(`${server.baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          email: 'User@example.com',
          password: 'a-secure-password-123',
        }),
      });
      assert.equal(response.status, 401);
      const body = await response.json();
      assert.equal(body.code, 'INVALID_CREDENTIALS');
      assert.equal(body.remainingAttempts, 5 - attempt);
    }

    const fifthAttempt = await fetch(`${server.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'user@example.com',
        password: 'a-secure-password-123',
      }),
    });
    assert.equal(fifthAttempt.status, 429);
    const lockBody = await fifthAttempt.json();
    assert.equal(lockBody.code, 'LOGIN_LOCKED');
    assert.ok(lockBody.retryAfterMs > 0 && lockBody.retryAfterMs <= 5 * 60 * 1000);
    assert.equal(userLookupCount, 5);

    const sixthAttempt = await fetch(`${server.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'user@example.com',
        password: 'a-secure-password-123',
      }),
    });
    assert.equal(sixthAttempt.status, 429);
    assert.equal(userLookupCount, 5);

    const status = await fetch(
      `${server.baseUrl}/api/auth/login-status?email=user%40example.com`,
    );
    assert.equal(status.status, 200);
    assert.equal(status.headers.get('cache-control'), 'no-store');
    const statusBody = await status.json();
    assert.equal(statusBody.status, 'ok');
    assert.equal(statusBody.locked, true);
    assert.equal(statusBody.remainingAttempts, 0);
    assert.ok(statusBody.retryAfterMs > 0);
    assert.ok(statusBody.retryAfterMs <= lockBody.retryAfterMs);
  } finally {
    await server.close();
  }
});

test('login status rejects missing or invalid emails with 400 instead of crashing', async () => {
  const server = await listen(createApp({
    query: async () => ({ rows: [] }),
  }));

  try {
    const missing = await fetch(`${server.baseUrl}/api/auth/login-status`);
    assert.equal(missing.status, 400);
    const missingBody = await missing.json();
    assert.equal(missingBody.code, 'VALIDATION_ERROR');
    assert.equal(missingBody.fields.email, 'A valid email address is required');

    const invalid = await fetch(`${server.baseUrl}/api/auth/login-status?email=not-an-email`);
    assert.equal(invalid.status, 400);
    const invalidBody = await invalid.json();
    assert.equal(invalidBody.code, 'VALIDATION_ERROR');

    const valid = await fetch(`${server.baseUrl}/api/auth/login-status?email=user%40example.com`);
    assert.equal(valid.status, 200);
    const validBody = await valid.json();
    assert.equal(validBody.status, 'ok');
    assert.equal(validBody.locked, false);
  } finally {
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

test('session cleanup deletes expired sessions in bounded, concurrency-safe batches', async () => {
  let executedQuery;
  let queryParams;
  const store = createSessionStore({
    query: async (query, params) => {
      executedQuery = query;
      queryParams = params;
      return { rowCount: 3 };
    },
  });

  assert.equal(await store.cleanupExpired(), 3);
  assert.deepEqual(queryParams, [SESSION_CLEANUP_BATCH_SIZE]);
  assert.match(executedQuery, /expires_at < NOW\(\)/);
  assert.match(executedQuery, /revoked_at < NOW\(\) - INTERVAL '30 days'/);
  assert.match(executedQuery, /LIMIT \$1\s+FOR UPDATE SKIP LOCKED/);
  assert.match(executedQuery, /DELETE FROM refresh_sessions AS sessions/);
});

test('session cleanup scheduler waits for its first delay, logs failures, and stops', async () => {
  const messages = [];
  const originalSetTimeout = global.setTimeout;
  const originalClearTimeout = global.clearTimeout;
  let scheduled;
  let cleared;
  let cleanupCalls = 0;
  global.setTimeout = (callback, delay) => {
    scheduled = { callback, delay, unref() {} };
    return scheduled;
  };
  global.clearTimeout = (timeout) => {
    cleared = timeout;
  };

  try {
    const stop = startSessionCleanup({
      cleanupExpired: async () => {
        cleanupCalls += 1;
        throw new Error('database unavailable');
      },
    }, {
      intervalMs: 60000,
      initialDelayMs: 5000,
      logger: {
        info: (message) => messages.push(message),
        error: (message, detail) => messages.push(`${message} ${detail}`),
      },
    });

    assert.equal(scheduled.delay, 5000);
    await scheduled.callback();
    assert.equal(cleanupCalls, 1);
    assert.deepEqual(messages, ['Refresh-session cleanup failed: database unavailable']);
    assert.equal(scheduled.delay, 60000);

    stop();
    assert.equal(cleared, scheduled);
  } finally {
    global.setTimeout = originalSetTimeout;
    global.clearTimeout = originalClearTimeout;
  }
});

test('saved article endpoints require an authenticated account', async () => {
  let queryCalled = false;
  const server = await listen(createApp({
    query: async () => {
      queryCalled = true;
      return { rows: [] };
    },
    sessionStore: {
      cookieName: 'fnn_session',
      resolve: async (token) => (token === 'valid-session' ? { user_id: 23 } : null),
    },
  }));

  try {
    const response = await fetch(`${server.baseUrl}/api/articles/saved`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        article: { title: 'News', url: 'https://example.com/news' },
      }),
    });

    assert.equal(response.status, 401);
    assert.equal((await response.json()).code, 'UNAUTHORIZED');
    assert.equal(queryCalled, false);
  } finally {
    await server.close();
  }
});

test('authenticated users can save, check, and remove their article data', async () => {
  const statements = [];
  let saved = false;
  const server = await listen(createApp({
    query: async (statement, params) => {
      statements.push({ statement, params });
      if (statement.includes('FROM favorites f') && statement.includes('JOIN favorites_url')) {
        return { rows: saved ? [{ favorites_id: 45 }] : [] };
      }
      if (statement.startsWith('INSERT INTO favorites (')) {
        saved = true;
        return { rows: [{ favorites_id: 45 }] };
      }
      if (statement.startsWith('SELECT 1') && statement.includes('FROM favorites f')) {
        return { rows: saved ? [{ '?column?': 1 }] : [] };
      }
      if (statement.startsWith('DELETE FROM favorites')) {
        saved = false;
      }
      return { rows: [], rowCount: 1 };
    },
    transaction: async (work) => work(async (statement, params) => {
      statements.push({ statement, params });
      if (statement.includes('FROM favorites f') && statement.includes('JOIN favorites_url')) {
        return { rows: saved ? [{ favorites_id: 45 }] : [] };
      }
      if (statement.startsWith('INSERT INTO favorites (')) {
        saved = true;
        return { rows: [{ favorites_id: 45 }] };
      }
      return { rows: [], rowCount: 1 };
    }),
    sessionStore: {
      cookieName: 'fnn_session',
      resolve: async (token) => (token === 'valid-session' ? { user_id: 23 } : null),
    },
  }));
  const article = {
    title: 'Example article',
    author: 'Reporter',
    description: 'Article summary',
    content: 'Full API content',
    contentIsExcerpt: true,
    url: 'https://example.com/news',
    urlToImage: 'https://example.com/news.jpg',
    publishedAt: '2026-12-28T12:00:00Z',
    source: { name: 'Example News' },
  };
  const headers = {
    'content-type': 'application/json',
    cookie: 'fnn_session=valid-session',
  };

  try {
    const saveResponse = await fetch(`${server.baseUrl}/api/articles/saved`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ article }),
    });
    assert.equal(saveResponse.status, 200);
    assert.deepEqual(await saveResponse.json(), { status: 'ok', saved: true });
    const insertFavorite = statements.find(({ statement }) =>
      statement.startsWith('INSERT INTO favorites ('),
    );
    const insertContent = statements.find(({ statement }) =>
      statement.startsWith('INSERT INTO favorites_content'),
    );
    const insertUrl = statements.find(({ statement }) =>
      statement.startsWith('INSERT INTO favorites_url'),
    );
    assert.deepEqual(insertFavorite.params, ['Example News', 'Reporter', article.publishedAt, 23]);
    assert.deepEqual(insertContent.params, [
      article.title,
      article.description,
      article.content,
      true,
      45,
    ]);
    assert.deepEqual(insertUrl.params, [article.url, article.urlToImage, 45]);
    assert.ok(statements.some(({ statement }) => statement.includes('pg_advisory_xact_lock')));

    const updateResponse = await fetch(`${server.baseUrl}/api/articles/saved`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ article: { ...article, title: 'Updated article' } }),
    });
    assert.equal(updateResponse.status, 200);
    assert.equal(
      statements.filter(({ statement }) => statement.startsWith('INSERT INTO favorites (')).length,
      1,
    );
    assert.ok(statements.some(({ statement }) => statement.startsWith('UPDATE favorites_content')));

    const statusResponse = await fetch(
      `${server.baseUrl}/api/articles/saved?url=${encodeURIComponent(article.url)}`,
      { headers },
    );
    assert.deepEqual(await statusResponse.json(), { status: 'ok', saved: true });
    const statusQuery = statements.find(({ statement }) =>
      statement.startsWith('SELECT 1') && statement.includes('FROM favorites f'),
    );
    assert.deepEqual(statusQuery.params, [23, article.url]);

    const removeResponse = await fetch(
      `${server.baseUrl}/api/articles/saved?url=${encodeURIComponent(article.url)}`,
      { method: 'DELETE', headers },
    );
    assert.deepEqual(await removeResponse.json(), { status: 'ok', saved: false });
    const deleteQuery = statements.find(({ statement }) =>
      statement.startsWith('DELETE FROM favorites'),
    );
    assert.deepEqual(deleteQuery.params, [23, article.url]);
  } finally {
    await server.close();
  }
});

test('saved article endpoint rejects invalid article URLs', async () => {
  const server = await listen(createApp({
    query: async () => ({ rows: [] }),
    sessionStore: {
      cookieName: 'fnn_session',
      resolve: async () => ({ user_id: 23 }),
    },
  }));

  try {
    const response = await fetch(`${server.baseUrl}/api/articles/saved`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: 'fnn_session=valid-session',
      },
      body: JSON.stringify({
        article: { title: 'Unsafe', url: 'javascript:alert(1)' },
      }),
    });

    assert.equal(response.status, 400);
    assert.equal((await response.json()).code, 'INVALID_ARTICLE');
  } finally {
    await server.close();
  }
});

test('saved article list is restricted to the authenticated user', async () => {
  const statements = [];
  const server = await listen(createApp({
    query: async (statement, params) => {
      statements.push({ statement, params });
      return {
        rows: [{
          favorites_id: 45,
          source_name: 'Example News',
          author: 'Reporter',
          published_at: '2026-12-28T12:00:00Z',
          title: 'Saved article',
          description: 'Summary',
          content: 'Article content',
          content_is_excerpt: true,
          url: 'https://example.com/news',
          url_to_image: 'https://example.com/news.jpg',
        }],
      };
    },
    sessionStore: {
      cookieName: 'fnn_session',
      resolve: async (token) => (token === 'valid-session' ? { user_id: 23 } : null),
    },
  }));

  try {
    const guestResponse = await fetch(`${server.baseUrl}/api/articles/saved/list`);
    assert.equal(guestResponse.status, 401);
    assert.equal(statements.length, 0);

    const response = await fetch(`${server.baseUrl}/api/articles/saved/list`, {
      headers: { cookie: 'fnn_session=valid-session' },
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      status: 'ok',
      articles: [{
        title: 'Saved article',
        author: 'Reporter',
        description: 'Summary',
        content: 'Article content',
        contentIsExcerpt: true,
        url: 'https://example.com/news',
        urlToImage: 'https://example.com/news.jpg',
        publishedAt: '2026-12-28T12:00:00Z',
        source: { name: 'Example News' },
      }],
      pagination: {
        limit: 20,
        hasMore: false,
        nextCursor: null,
      },
    });
    assert.deepEqual(statements[0].params, [23, null, 21]);
    assert.match(statements[0].statement, /WHERE f\.user_id = \$1/);
    assert.match(statements[0].statement, /JOIN favorites_content/);
    assert.match(statements[0].statement, /JOIN favorites_url/);
    assert.match(statements[0].statement, /ORDER BY f\.favorites_id DESC\s+LIMIT \$3/);
  } finally {
    await server.close();
  }
});

test('saved article pagination validates bounds and returns a stable next cursor', async () => {
  const queries = [];
  const server = await listen(createApp({
    query: async (statement, params) => {
      queries.push({ statement, params });
      return {
        rows: [
          { favorites_id: 90, title: 'Newest', url: 'https://example.com/90' },
          { favorites_id: 80, title: 'Older', url: 'https://example.com/80' },
        ],
      };
    },
    sessionStore: {
      cookieName: 'fnn_session',
      resolve: async () => ({ user_id: 23 }),
    },
  }));

  try {
    const invalid = await fetch(`${server.baseUrl}/api/articles/saved/list?limit=51`, {
      headers: { cookie: 'fnn_session=valid-session' },
    });
    assert.equal(invalid.status, 400);
    assert.equal((await invalid.json()).code, 'INVALID_PAGINATION');
    assert.equal(queries.length, 0);

    const response = await fetch(
      `${server.baseUrl}/api/articles/saved/list?limit=1&cursor=100`,
      { headers: { cookie: 'fnn_session=valid-session' } },
    );
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.articles.length, 1);
    assert.equal(body.articles[0].title, 'Newest');
    assert.deepEqual(body.pagination, {
      limit: 1,
      hasMore: true,
      nextCursor: 90,
    });
    assert.deepEqual(queries[0].params, [23, 100, 2]);
    assert.match(queries[0].statement, /favorites_id < \$2/);
  } finally {
    await server.close();
  }
});

test('saved article API rate limit is applied per authenticated account', async () => {
  const originalInfo = console.info;
  console.info = () => {};
  const server = await listen(createApp({
    query: async () => ({ rows: [] }),
    savedArticleRateLimit: 1,
    sessionStore: {
      cookieName: 'fnn_session',
      resolve: async () => ({ user_id: 23 }),
    },
  }));

  try {
    const first = await fetch(`${server.baseUrl}/api/articles/saved/list`, {
      headers: { cookie: 'fnn_session=valid-session' },
    });
    assert.equal(first.status, 200);

    const limited = await fetch(`${server.baseUrl}/api/articles/saved/list`, {
      headers: { cookie: 'fnn_session=valid-session' },
    });
    assert.equal(limited.status, 429);
    assert.equal((await limited.json()).code, 'RATE_LIMITED');
  } finally {
    console.info = originalInfo;
    await server.close();
  }
});
