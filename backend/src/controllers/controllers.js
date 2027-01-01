const { registerUser, loginUser } = require('../services/authService');
const { parseCookieHeader } = require('../config/session');
const { createLoginAttemptStore } = require('../services/loginAttemptStore');
const {
  normalizeEmail,
  validateEmailAddress,
  validateLoginInput,
} = require('../services/authValidationService');

function createAuthController({
  query,
  transaction,
  jwtConfig,
  sessionStore,
  loginAttemptStore = createLoginAttemptStore({ query }),
}) {
  async function register(req, res) {
    try {
      const result = await registerUser({ query, transaction, input: req.body || {} });
      if (result.kind === 'validation_error') {
        return res.status(400).json({ status: 'error', code: 'VALIDATION_ERROR', fields: result.errors });
      }
      if (result.kind === 'conflict' || result.kind === 'success') {
        return res.status(202).json({
          status: 'accepted',
          message: 'If your registration can be completed, you can continue by signing in. If you already have an account, sign in with it.',
        });
      }

      throw new Error('Registration returned an unexpected result');
    } catch (error) {
      console.error('Registration failed:', error.message);
      return res.status(500).json({ status: 'error', code: 'REGISTRATION_UNAVAILABLE', message: 'Registration is temporarily unavailable' });
    }
  }

  async function login(req, res) {
    res.set('Cache-Control', 'no-store');
    try {
      const input = req.body || {};
      const validation = validateLoginInput(input);
      if (Object.keys(validation.errors).length > 0) {
        return res.status(400).json({
          status: 'error',
          code: 'VALIDATION_ERROR',
          fields: validation.errors,
        });
      }

      const email = normalizeEmail(input.email);
      const currentLock = await loginAttemptStore.getStatus(email);
      if (currentLock.locked) {
        return res.status(429).json({
          status: 'error',
          code: 'LOGIN_LOCKED',
          message: 'Too many failed sign-in attempts. Try again when the timer ends.',
          retryAfterMs: currentLock.retryAfterMs,
          remainingAttempts: 0,
        });
      }

      const result = await loginUser({ query, input, jwtConfig });
      if (result.kind === 'validation_error') {
        return res.status(400).json({ status: 'error', code: 'VALIDATION_ERROR', fields: result.errors });
      }
      if (result.kind === 'invalid_credentials') {
        const lockStatus = await loginAttemptStore.recordFailure(email);
        if (lockStatus.locked) {
          return res.status(429).json({
            status: 'error',
            code: 'LOGIN_LOCKED',
            message: 'Too many failed sign-in attempts. Try again when the timer ends.',
            retryAfterMs: lockStatus.retryAfterMs,
            remainingAttempts: 0,
          });
        }
        return res.status(401).json({
          status: 'error',
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password',
          remainingAttempts: lockStatus.remainingAttempts,
        });
      }

      await loginAttemptStore.clear(email);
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

  async function loginStatus(req, res) {
    res.set('Cache-Control', 'no-store');
    const email = req.query.email;
    const validation = validateEmailAddress(email);
    if (!validation.valid) {
      return res.status(400).json({
        status: 'error',
        code: 'VALIDATION_ERROR',
        fields: { email: 'A valid email address is required' },
      });
    }

    try {
      const lockStatus = await loginAttemptStore.getStatus(normalizeEmail(email));
      return res.json({
        status: 'ok',
        locked: lockStatus.locked,
        retryAfterMs: lockStatus.retryAfterMs,
        remainingAttempts: lockStatus.remainingAttempts,
      });
    } catch (error) {
      console.error('Login lockout status lookup failed:', error.message);
      return res.status(503).json({
        status: 'error',
        code: 'LOGIN_STATUS_UNAVAILABLE',
        message: 'Sign-in status is temporarily unavailable',
      });
    }
  }

  async function logout(req, res) {
    try {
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

  return { register, login, loginStatus, logout };
}

module.exports = { createAuthController };
