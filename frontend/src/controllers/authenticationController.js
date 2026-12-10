function renderLogin(req, res) {
  res.render('authentication/login.ejs');
}

async function handleLogin(req, res) {
  const authService = require('../services/authService');

  try {
    const { email, password } = req.body;

    const result = await authService.login(email, password);

    if (result.status === 'ok') {
      return res.redirect('/');
    }

    return res.render('authentication/login.ejs', {
      error: result.message || 'Invalid email or password',
      email,
    });
  } catch (error) {
    console.error('Login error:', error.message);
    return res.render('authentication/login.ejs', {
      error: 'Something went wrong. Please try again.',
      email: req.body?.email || '',
    });
  }
}

async function handleRegister(req, res) {
  const authService = require('../services/authService');

  try {
    const { name, email, password } = req.body;

    const result = await authService.register(name, email, password);

    if (result.status === 'created') {
      return res.redirect('/');
    }

    return res.render('authentication/login.ejs', {
      error: result.message || 'Registration failed',
      email,
    });
  } catch (error) {
    console.error('Register error:', error.message);
    return res.render('authentication/login.ejs', {
      error: 'Something went wrong. Please try again.',
      email: req.body?.email || '',
    });
  }
}

async function logout(req, res) {
  return res.redirect('/');
}

async function getMe(req, res) {
  return res.status(501).json({ status: 'error', message: 'Session introspection is not configured' });
}

module.exports = {
  renderLogin,
  handleLogin,
  handleRegister,
  logout,
  getMe,
};
