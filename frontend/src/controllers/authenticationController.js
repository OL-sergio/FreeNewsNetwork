const sessionService = require('../services/sessionService');

function renderLogin(req, res) {
  const messages = {
    favorites: 'Sign in to view your saved articles.',
    account: 'Sign in to view your account.',
  };
  const message = messages[req.query.message] || null;
  res.render('authentication/login.ejs', { message });
}

async function handleLogin(req, res) {
  const authService = require('../services/authService');

  try {
    const { email, password } = req.body;

    const result = await authService.login(email, password);

    if (result.status === 'ok') {
      sessionService.setSessionCookie(res, result.cookie);
      // Clear dismissal cookie so the welcome alert shows after this login
      res.clearCookie('dismissed_welcome_alert', { path: '/' });
      return res.redirect('/');
    }

    const validationMessage =
      result.fields && (result.fields.email || result.fields.password);
    return res.render('authentication/login.ejs', {
      loginError: validationMessage || result.message || 'Invalid email or password',
      email,
      loginLockoutMs: result.retryAfterMs || 0,
      loginAttemptsRemaining: result.remainingAttempts,
    });
  } catch (error) {
    console.error('Login error:', error.message);
    return res.render('authentication/login.ejs', {
      loginError: 'Something went wrong. Please try again.',
      email: req.body?.email || '',
    });
  }
}

async function getLoginLockStatus(req, res) {
  try {
    const result = await require('../services/authService').getLoginLockStatus(req.query.email);
    return res.json(result);
  } catch (error) {
    const status = error.response && error.response.status;
    console.error('Login lockout status request failed:', error.message);
    return res.status(status && status < 500 ? status : 503).json({
      status: 'error',
      code: 'LOGIN_STATUS_UNAVAILABLE',
      message: 'Sign-in status is temporarily unavailable',
    });
  }
}

async function handleRegister(req, res) {
  const authService = require('../services/authService');

  try {
    const { name, email, password } = req.body;

    const result = await authService.register(name, email, password);

    if (result.status === 'accepted') {
      return res.render('authentication/login.ejs', {
        registrationNotice: result.message,
        name,
        email,
        showSignUp: true,
      });
    }

    const validationMessage = result.fields && (
      result.fields.name || result.fields.email || result.fields.password
    );
    return res.render('authentication/login.ejs', {
      registerError:
        validationMessage ||
        result.message ||
        'Registration failed',
      name,
      email,
      showSignUp: true,
    });
  } catch (error) {
    console.error('Register error:', error.message);
    return res.render('authentication/login.ejs', {
      registerError: 'Something went wrong. Please try again.',
      name: req.body?.name || '',
      email: req.body?.email || '',
      showSignUp: true,
    });
  }
}

async function logout(req, res) {
  try {
    await require('../services/authService').logout(req.headers.cookie || null);
  } finally {
    sessionService.clearSessionCookie(res);
    // Clear dismissal cookie so welcome alert shows again on next login
    res.clearCookie('dismissed_welcome_alert', { path: '/' });
  }
  return res.redirect('/');
}

async function getMe(req, res) {
  return res.status(501).json({ status: 'error', message: 'Session introspection is not configured' });
}

module.exports = {
  renderLogin,
  handleLogin,
  getLoginLockStatus,
  handleRegister,
  logout,
  getMe,
};
