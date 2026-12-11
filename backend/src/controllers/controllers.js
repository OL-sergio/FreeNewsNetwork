const { registerUser, loginUser } = require('../services/authService');
const { parseCookieHeader } = require('../config/session');

function createAuthController({ query, transaction, jwtConfig, sessionStore }) {
  async function register(req, res) {
    try {
      const result = await registerUser({ query, transaction, input: req.body || {}, jwtConfig });
      if (result.kind === 'validation_error') {
        return res.status(400).json({ status: 'error', code: 'VALIDATION_ERROR', fields: result.errors });
      }
      if (result.kind === 'conflict') {
        return res.status(409).json({ status: 'error', code: 'REGISTRATION_FAILED', message: result.message });
      }

      let cookieValue = null;
      if (sessionStore) {
        const session = await sessionStore.issue(result.user.user_id);
        cookieValue = session.token;
        res.cookie(sessionStore.cookieName, cookieValue, sessionStore.cookieOptions());
      }

      return res.status(201).json({ status: 'ok', user: result.user, accessToken: result.accessToken });
    } catch (error) {
      console.error('Registration failed:', error.message);
      return res.status(500).json({ status: 'error', code: 'REGISTRATION_UNAVAILABLE', message: 'Registration is temporarily unavailable' });
    }
  }

  async function login(req, res) {
    try {
      const result = await loginUser({ query, input: req.body || {}, jwtConfig });
      if (result.kind === 'validation_error') {
        return res.status(400).json({ status: 'error', code: 'VALIDATION_ERROR', fields: result.errors });
      }
      if (result.kind === 'invalid_credentials') {
        return res.status(401).json({ status: 'error', code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' });
      }

      if (sessionStore) {
        const session = await sessionStore.issue(result.user.user_id);
        res.cookie(sessionStore.cookieName, session.token, sessionStore.cookieOptions());
      }

      return res.status(200).json({ status: 'ok', user: result.user, accessToken: result.accessToken });
    } catch (error) {
      console.error('Login failed:', error.message);
      return res.status(500).json({ status: 'error', code: 'LOGIN_UNAVAILABLE', message: 'Login is temporarily unavailable' });
    }
  }

  async function logout(req, res) {
    try {
      console.error('[controller.logout] sessionStore present:', Boolean(sessionStore), '| cookie header:', req.headers.cookie ? 'yes' : 'no');
      if (sessionStore) {
        const token = parseCookieHeader(req.headers.cookie)[sessionStore.cookieName];
        if (token) {
          await sessionStore.revoke(token);
        }
        res.clearCookie(sessionStore.cookieName, sessionStore.cookieOptions());
      }
      return res.status(200).json({ status: 'ok', message: 'Logged out successfully' });
    } catch (error) {
      console.error('Logout failed:', error.message);
      return res.status(500).json({ status: 'error', code: 'LOGOUT_UNAVAILABLE', message: 'Logout is temporarily unavailable' });
    }
  }

  async function renderHome(req, res) {
    try {
      const user = req.session ? req.session.user : null;
      return res.render('index', { user: user });
    } catch (error) {
      console.error('Render failed:', error.message);
      return res.status(500).json({ status: 'error', message: 'Unable to render page' });
    }
  }

  return { register, login, logout, renderHome };
}

module.exports = { createAuthController };
