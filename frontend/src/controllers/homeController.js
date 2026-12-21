const backendService = require('../services/backendService');

async function renderHome(req, res) {
  try {
    const user = await backendService.getSessionUser(req.headers.cookie || null);
    // Check for dismissal cookie to prevent re-rendering welcome alert
    const dismissedWelcomeAlert = req.headers.cookie?.includes('dismissed_welcome_alert=1');
    res.render('index', { user, dismissedWelcomeAlert });
  } catch (error) {
    console.error('Home render error:', error.message);
    res.render('index', { user: null, dismissedWelcomeAlert: false });
  }
}

module.exports = {
  renderHome,
};
