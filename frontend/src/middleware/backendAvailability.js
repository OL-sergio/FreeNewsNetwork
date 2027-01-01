const backendService = require('../services/backendService');

const SERVICE_UNAVAILABLE_MESSAGE =
  'The service is temporarily unavailable. Please try again shortly.';

async function requireBackendAvailability(req, res, next) {
  if (req.path.startsWith('/api/') || req.path === '/error/400') {
    return next();
  }

  try {
    await backendService.getHealth();
    return next();
  } catch (error) {
    console.error('Page request blocked because backend is unavailable:', error.message);
    return res.status(503).render('error-400', {
      user: null,
      statusCode: 503,
      errorTitle: 'Service Unavailable',
      message: SERVICE_UNAVAILABLE_MESSAGE,
      backUrl: req.originalUrl || '/',
      backLabel: 'Try again',
    });
  }
}

module.exports = requireBackendAvailability;
