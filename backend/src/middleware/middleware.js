const { verifyAccessToken } = require('../services/authService');
const { parseCookieHeader } = require('../config/session');

function getJwtConfig() {
  return {
    secret: process.env.JWT_ACCESS_SECRET,
    issuer: process.env.JWT_ISSUER || 'free-news-network',
    audience: process.env.JWT_AUDIENCE || 'free-news-network-client',
  };
}

// Builds an auth guard that accepts either:
//  - a Bearer access token in the Authorization header, or
//  - an HttpOnly cookie session resolved against the database-backed session store.
function requireAuth({ sessionStore } = {}) {
  return async function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7)
      : null;

    if (bearerToken) {
      const result = verifyAccessToken(bearerToken, getJwtConfig());
      if (result.valid) {
        req.user = result.decoded;
        return next();
      }
      return res.status(401).json({
        status: 'error',
        code: 'UNAUTHORIZED',
        message: 'A valid access token is required',
      });
    }

    if (sessionStore) {
      const cookies = parseCookieHeader(req.headers.cookie);
      const session = await sessionStore.resolve(cookies[sessionStore.cookieName]);
      if (session) {
        req.user = { sub: String(session.user_id), session_id: session.session_id };
        return next();
      }
    }

    return res.status(401).json({
      status: 'error',
      code: 'UNAUTHORIZED',
      message: 'A valid access token is required',
    });
  };
}

module.exports = { requireAuth };
