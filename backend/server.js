require('dotenv').config({
  path: require('node:path').join(__dirname, '.env'),
});

const express = require('express');
const {
  checkDatabase,
  closeDatabase,
  pool,
} = require('./src/config/database');

const port = Number.parseInt(process.env.PORT || '5000', 10);

function createApp({ query = (sql) => pool.query(sql) } = {}) {
  const app = express();

  app.use(express.json());
  app.get('/health', async (req, res) => {
    try {
      await query('SELECT 1');
      return res.json({ status: 'ok', database: 'connected' });
    } catch (error) {
      console.error('PostgreSQL health check failed:', error.message);
      return res.status(503).json({ status: 'error', database: 'disconnected' });
    }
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
