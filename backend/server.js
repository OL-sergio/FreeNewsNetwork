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

const port = Number.parseInt(process.env.PORT || '5000', 10);

function getJwtConfig() {
  return {
    secret: process.env.JWT_ACCESS_SECRET,
    issuer: process.env.JWT_ISSUER || 'free-news-network',
    audience: process.env.JWT_AUDIENCE || 'free-news-network-client',
    expiresIn: process.env.ACCESS_TOKEN_TTL || '15m',
  };
}

function createApp({
  query = (sql, params) => pool.query(sql, params),
  transaction,
  sessionStore,
} = {}) {
  const app = express();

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

  app.use(express.json({ limit: '16kb' }));

  app.get('/health', async (req, res) => {
    try {
      await query('SELECT 1');
      return res.json({ status: 'ok', database: 'connected' });
    } catch (error) {
      console.error('PostgreSQL health check failed:', error.message);
      return res.status(503).json({ status: 'error', database: 'disconnected' });
    }
  });

  // Rate limiting for auth routes
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api/auth', limiter);

  app.use(createAuthRouter({
    query,
    transaction: runTransaction,
    jwtConfig: getJwtConfig(),
    sessionStore: sessionStore || createSessionStore({
      query,
      ttlSeconds: process.env.SESSION_TTL_SECONDS,
      secureCookie: process.env.NODE_ENV === 'production',
    }),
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
  await checkDatabase();

  return new Promise((resolve, reject) => {
    const server = app.listen(port);
    server.once('error', reject);
    server.once('listening', () => {
      server.removeListener('error', reject);
      console.log(`Backend listening at http://localhost:${port}`);
      resolve(server);
    });
  });
}

if (require.main === module) {
  startServer().catch(async (error) => {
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
};
