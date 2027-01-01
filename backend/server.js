require('dotenv').config({
  path: require('node:path').join(__dirname, '.env'),
});

const express = require('express');
const { rateLimit } = require('express-rate-limit');
const {
  checkDatabase,
  closeDatabase,
  pool,
} = require('./src/config/database');

const { createAuthRouter } = require('./src/routes/routers');
const { createSessionStore } = require('./src/config/session');
const { startSessionCleanup } = require('./src/config/sessionCleanup');
const { createLoginAttemptStore } = require('./src/services/loginAttemptStore');

const port = Number.parseInt(process.env.PORT || '5000', 10);

function getJwtConfig() {
  return {
    secret: process.env.JWT_ACCESS_SECRET,
    issuer: process.env.JWT_ISSUER || 'free-news-network',
    audience: process.env.JWT_AUDIENCE || 'free-news-network-client',
    expiresIn: process.env.ACCESS_TOKEN_TTL || '15m',
  };
}

function validateJwtSecret(secret = process.env.JWT_ACCESS_SECRET) {
  const configuredSecret = typeof secret === 'string' ? secret : '';
  const normalizedSecret = configuredSecret.trim();
  const hasPlaceholder = /(?:change.?me|replace.?me|placeholder|your.?secret|example)/i.test(normalizedSecret);
  const hasInsufficientVariety = new Set(normalizedSecret).size < 8;

  if (
    configuredSecret !== normalizedSecret ||
    Buffer.byteLength(normalizedSecret, 'utf8') < 32 ||
    hasPlaceholder ||
    hasInsufficientVariety
  ) {
    throw new Error('JWT_ACCESS_SECRET must be at least 32 bytes and must not be a placeholder or low-variety value.');
  }

  return normalizedSecret;
}

function createApp({
  query = (sql, params) => pool.query(sql, params),
  transaction,
  sessionStore,
  loginAttemptStore,
  savedArticleRateLimit,
} = {}) {
  const app = express();
  const activeSessionStore = sessionStore || createSessionStore({
    query,
    ttlSeconds: process.env.SESSION_TTL_SECONDS,
    secureCookie: process.env.NODE_ENV === 'production',
  });
  app.locals.sessionStore = activeSessionStore;
  const activeLoginAttemptStore = loginAttemptStore || createLoginAttemptStore({ query });
  app.locals.loginAttemptStore = activeLoginAttemptStore;

  const runTransaction = transaction || (async (work) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work((sql, params) => client.query(sql, params));
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  });

  app.use(express.json({ limit: '64kb' }));

  app.get('/health', async (req, res) => {
    try {
      await query('SELECT 1');
      return res.json({
        status: 'ok',
        database: 'connected',
        pool: {
          total: pool.totalCount,
          idle: pool.idleCount,
          waiting: pool.waitingCount,
        },
      });
    } catch (error) {
      console.error('PostgreSQL health check failed:', error.message);
      return res.status(503).json({ status: 'error', database: 'disconnected' });
    }
  });

  app.use((req, res, next) => {
    if (!req.path.startsWith('/api/')) return next();
    const startedAt = process.hrtime.bigint();
    res.once('finish', () => {
      console.info(JSON.stringify({
        event: 'http_request',
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs: Number(process.hrtime.bigint() - startedAt) / 1e6,
      }));
    });
    return next();
  });

  // Rate limiting for auth routes
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 50, // Limit each IP to 50 auth requests per 15-minute window
    standardHeaders: true,
    legacyHeaders: false,
    // The lockout-status lookup is a read-only check used by the sign-in form.
    skip: (req) =>
      req.path === '/login-status' ||
      req.path === '/api/auth/login-status' ||
      req.originalUrl.split('?')[0] === '/api/auth/login-status',
  });
  app.use('/api/auth', limiter);

  app.use(createAuthRouter({
    query,
    transaction: runTransaction,
    jwtConfig: getJwtConfig(),
    sessionStore: activeSessionStore,
    loginAttemptStore: activeLoginAttemptStore,
    savedArticleRateLimit,
  }));

  // Add 404 handler
  app.use((req, res) => res.status(404).json({ status: 'error', code: 'NOT_FOUND' }));

  // Central error handling
  app.use((err, req, res, next) => {
    console.error('Request error:', err.message);
    res.status(500).json({ status: 'error', code: 'INTERNAL_ERROR' });
  });

  return app;
}

const app = createApp();

async function startServer() {
  validateJwtSecret();
  await checkDatabase();

  return new Promise((resolve, reject) => {
    const server = app.listen(port);
    server.once('error', reject);
    server.once('listening', () => {
      server.removeListener('error', reject);
      server.requestTimeout = 15000;
      server.headersTimeout = 20000;
      server.keepAliveTimeout = 5000;
      const stopSessionCleanup = startSessionCleanup(app.locals.sessionStore, {
        loginAttemptStore: app.locals.loginAttemptStore,
      });
      server.once('close', stopSessionCleanup);
      console.log(`Backend listening at http://localhost:${port}`);
      resolve(server);
    });
  });
}

if (require.main === module) {
  startServer().then((server) => {
    let shuttingDown = false;
    const shutdown = (signal) => {
      if (shuttingDown) return;
      shuttingDown = true;
      console.info(JSON.stringify({ event: 'server_shutdown', signal }));
      server.close(async (serverError) => {
        if (serverError) {
          console.error('Backend HTTP server shutdown failed:', serverError.message);
          process.exitCode = 1;
        }
        try {
          await closeDatabase();
        } catch (databaseError) {
          console.error('Failed to close PostgreSQL pool:', databaseError.message);
          process.exitCode = 1;
        }
      });
      if (typeof server.closeIdleConnections === 'function') {
        server.closeIdleConnections();
      }
    };
    process.once('SIGINT', () => shutdown('SIGINT'));
    process.once('SIGTERM', () => shutdown('SIGTERM'));
  }).catch(async (error) => {
    console.error('Backend startup failed:', error.message);
    process.exitCode = 1;
    await closeDatabase().catch((closeError) => {
      console.error('Failed to close PostgreSQL pool:', closeError.message);
    });
  });
}

module.exports = {
  app,
  createApp,
  startServer,
  validateJwtSecret,
};
