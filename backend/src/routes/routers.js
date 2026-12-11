const express = require('express');
const { createAuthController } = require('../controllers/controllers');
const { requireAuth } = require('../middleware/middleware');

function createAuthRouter({ query, transaction, jwtConfig, sessionStore }) {
  const router = express.Router();
  const controller = createAuthController({ query, transaction, jwtConfig, sessionStore });
  router.post('/api/auth/register', controller.register);
  router.post('/api/auth/login', controller.login);
  router.post('/api/auth/logout', requireAuth({ sessionStore }), controller.logout);
  router.get('/api/auth/session', requireAuth({ sessionStore }), async (req, res) => {
    const userResult = await query(
      'SELECT user_id, user_name, user_email FROM users WHERE user_id = $1 LIMIT 1',
      [Number(req.user.sub)],
    );
    res.json({ status: 'ok', user: userResult.rows[0] || req.user });
  });
  return router;
}

module.exports = { createAuthRouter };
