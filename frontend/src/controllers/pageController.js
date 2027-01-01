const backendService = require('../services/backendService');

async function renderPublicPage(req, res, view, title) {
  const user = await backendService.getSessionUser(req.headers.cookie || null);
  return res.render(view, { user, title });
}

async function renderAbout(req, res) {
  return renderPublicPage(req, res, 'about', 'About Free News Network');
}

async function renderContact(req, res) {
  return renderPublicPage(req, res, 'contact', 'Contact Us');
}

async function renderAccountPage(req, res, view, title) {
  const user = await backendService.getSessionUser(req.headers.cookie || null);
  if (!user) {
    return res.redirect('/login?message=account');
  }

  return res.render(view, { user, title });
}

async function renderProfile(req, res) {
  return renderAccountPage(req, res, 'profile', 'Your Profile');
}

async function renderSettings(req, res) {
  return renderAccountPage(req, res, 'settings', 'Account Settings');
}

function renderBadRequest(req, res) {
  return res.status(400).render('error-400', {
    user: null,
    message: 'The request could not be understood. Please check it and try again.',
    backUrl: '/',
    backLabel: 'Return home',
  });
}

module.exports = {
  renderAbout,
  renderContact,
  renderProfile,
  renderSettings,
  renderBadRequest,
};
