const backendService = require('../services/backendService');

async function renderHome(req, res) {
  const user = await backendService.getSessionUser(req.headers.cookie || null);
  res.render('index', { user });
}

module.exports = {
  renderHome,
};
