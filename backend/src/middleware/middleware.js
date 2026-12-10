const { verifyAccessToken } = require('../services/authService');

function getJwtConfig() {
  return {
    secret: process.env.JWT_ACCESS_SECRET,
    issuer: process.env.JWT_ISSUER || 'free-news-network',
    audience: process.env.JWT_AUDIENCE || 'free-news-network-client',
  };
}

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ')
    ? authHeader.slice(7)
    : null;

  const result = verifyAccessToken(token, getJwtConfig());
  if (!result.valid) {
    return res.status(401).json({
      status: 'error',
      code: 'UNAUTHORIZED',
      message: 'A valid access token is required',
    });
  }

  req.user = result.decoded;
  return next();
}

module.exports = { requireAuth };
