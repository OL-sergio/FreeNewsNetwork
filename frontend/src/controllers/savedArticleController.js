const backendService = require('../services/backendService');

async function renderFavorites(req, res) {
  const user = await backendService.getSessionUser(req.headers.cookie || null);
  if (!user) {
    return res.redirect('/login?message=favorites');
  }

  try {
    const response = await backendService.getSavedArticles(req.headers.cookie);
    return res.render('favorites', {
      user,
      articles: response.data.articles || [],
      pagination: response.data.pagination || { hasMore: false, nextCursor: null },
      loadError: null,
    });
  } catch (error) {
    console.error('Loading favorites page failed:', error.message);
    return res.status(502).render('favorites', {
      user,
      articles: [],
      pagination: { hasMore: false, nextCursor: null },
      loadError: 'Unable to load your saved articles right now. Please try again later.',
    });
  }
}

function sendBackendError(res, error, action) {
  if (error.response) {
    return res.status(error.response.status).json(error.response.data);
  }

  console.error(`${action} failed:`, error.message);
  return res.status(502).json({
    status: 'error',
    code: 'SAVED_ARTICLE_UNAVAILABLE',
    message: 'Unable to reach the saved articles service right now',
  });
}

async function save(req, res) {
  try {
    const response = await backendService.saveArticle(req.body && req.body.article, req.headers.cookie);
    return res.status(response.status).json(response.data);
  } catch (error) {
    return sendBackendError(res, error, 'Saving article');
  }
}

async function getSavedStatus(req, res) {
  try {
    const response = await backendService.getSavedArticleStatus(req.query.url, req.headers.cookie);
    return res.status(response.status).json(response.data);
  } catch (error) {
    return sendBackendError(res, error, 'Loading saved article status');
  }
}

async function list(req, res) {
  try {
    const response = await backendService.getSavedArticles(req.headers.cookie, {
      cursor: req.query.cursor,
      limit: req.query.limit,
    });
    return res.status(response.status).json(response.data);
  } catch (error) {
    return sendBackendError(res, error, 'Loading saved articles');
  }
}

async function remove(req, res) {
  try {
    const response = await backendService.removeSavedArticle(req.query.url, req.headers.cookie);
    return res.status(response.status).json(response.data);
  } catch (error) {
    return sendBackendError(res, error, 'Removing saved article');
  }
}

module.exports = { renderFavorites, save, getSavedStatus, list, remove };
