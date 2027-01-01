const path = require('node:path');

require('dotenv').config();

const express = require('express');

const routes = require('./src/routes');
const backendService = require('./src/services/backendService');
const { createRateLimiter } = require('./src/middleware/rateLimit');

const app = express();
const port = Number.parseInt(process.env.PORT || '3000', 10);
const proxyHopsValue = process.env.TRUST_PROXY_HOPS || '0';
if (!/^\d+$/.test(proxyHopsValue)) {
  throw new Error('TRUST_PROXY_HOPS must be a non-negative integer');
}
const configuredProxyHops = Number(proxyHopsValue);

if (configuredProxyHops > 0) {
  app.set('trust proxy', configuredProxyHops);
}

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.json({ limit: '64kb' }));
app.use(express.urlencoded({ extended: false, limit: '64kb' }));
app.use(express.static(path.join(__dirname, 'public')));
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
app.use('/api/news', createRateLimiter({ windowMs: 15 * 60 * 1000, max: 60 }));
app.use('/api/articles/saved', createRateLimiter({ windowMs: 15 * 60 * 1000, max: 120 }));
app.use(routes);

function startServer() {
  const server = app.listen(port, () => {
    console.log(`Frontend server listening at http://localhost:${port}`);
    console.log(`Backend connection target: ${backendService.getBackendUrl()}`);
  });
  server.requestTimeout = 15000;
  server.headersTimeout = 20000;
  server.keepAliveTimeout = 5000;
  return server;
}

if (require.main === module) {
  const server = startServer();
  let shuttingDown = false;
  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.info(JSON.stringify({ event: 'server_shutdown', signal }));
    server.close((error) => {
      if (error) {
        console.error('Frontend HTTP server shutdown failed:', error.message);
        process.exitCode = 1;
      }
    });
  };
  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

module.exports = app;
module.exports.startServer = startServer;