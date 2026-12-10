const express = require('express');
const { createAuthController } = require('../controllers/controllers');

function createAuthRouter({ query, transaction, jwtConfig }) {
  const router = express.Router();
  const controller = createAuthController({ query, transaction, jwtConfig });
  router.post('/api/auth/register', controller.register);
  router.post('/api/auth/login', controller.login);
  return router;
}

module.exports = { createAuthRouter };
