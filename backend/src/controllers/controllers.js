const { registerUser, loginUser } = require('../services/authService');

function createAuthController({ query, transaction, jwtConfig }) {
  async function register(req, res) {
    try {
      const result = await registerUser({ query, transaction, input: req.body || {}, jwtConfig });
      if (result.kind === 'validation_error') {
        return res.status(400).json({ status: 'error', code: 'VALIDATION_ERROR', fields: result.errors });
      }
      if (result.kind === 'conflict') {
        return res.status(409).json({ status: 'error', code: 'REGISTRATION_FAILED', message: result.message });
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
      return res.status(200).json({ status: 'ok', user: result.user, accessToken: result.accessToken });
    } catch (error) {
      console.error('Login failed:', error.message);
      return res.status(500).json({ status: 'error', code: 'LOGIN_UNAVAILABLE', message: 'Login is temporarily unavailable' });
    }
  }

  return { register, login };
}

module.exports = { createAuthController };
