const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { createAuthController } = require('../controllers/controllers');
const { createSavedArticleController } = require('../controllers/savedArticleController');
const { requireAuth } = require('../middleware/middleware');

function createAuthRouter({
  query,
  transaction,
  jwtConfig,
  sessionStore,
  loginAttemptStore,
  savedArticleRateLimit = 120,
}) {
  const router = express.Router();
  const controller = createAuthController({
    query,
    transaction,
    jwtConfig,
    sessionStore,
    loginAttemptStore,
  });
  const savedArticleController = createSavedArticleController({ query, transaction });
  const auth = requireAuth({ sessionStore });
  const savedArticleLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: savedArticleRateLimit,
    keyGenerator: (req) => String(req.user.sub),
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({
      status: 'error',
      code: 'RATE_LIMITED',
      message: 'Too many saved-article requests. Please try again later.',
    }),
  });

  router.post('/api/auth/register', controller.register);
  router.post('/api/auth/login', controller.login);
  router.get('/api/auth/login-status', controller.loginStatus);
  router.post('/api/auth/logout', requireAuth({ sessionStore }), controller.logout);
  router.get('/api/auth/session', auth, async (req, res) => {
    const userResult = await query(
      'SELECT user_id, user_name, user_email FROM users WHERE user_id = $1 LIMIT 1',
      [Number(req.user.sub)],
    );
    res.json({ status: 'ok', user: userResult.rows[0] || req.user });
  });
  router.post('/api/articles/saved', auth, savedArticleLimiter, savedArticleController.save);
  router.get('/api/articles/saved/list', auth, savedArticleLimiter, savedArticleController.list);
  router.get('/api/articles/saved', auth, savedArticleLimiter, savedArticleController.getSavedStatus);
  router.delete('/api/articles/saved', auth, savedArticleLimiter, savedArticleController.remove);
  return router;
}

module.exports = { createAuthRouter };
