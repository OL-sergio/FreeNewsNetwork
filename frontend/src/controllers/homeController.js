const backendService = require('../services/backendService');

async function renderHome(req, res) {
  try {
    const user = await backendService.getSessionUser(req.headers.cookie || null);
    res.render('index', { user });
  } catch (error) {
    console.error('Home render error:', error.message);
    res.render('index', { user: null });
  }
}

module.exports = {
  renderHome,
};
