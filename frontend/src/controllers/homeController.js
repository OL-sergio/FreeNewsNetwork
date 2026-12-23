const backendService = require('../services/backendService');
const newsService = require('../services/newsService');

const ARTICLE_CATEGORIES = [
  'business',
  'entertainment',
  'general',
  'health',
  'science',
  'sports',
  'technology',
];
const INITIAL_ARTICLE_COUNT = 12;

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

async function renderArticles(req, res) {
  try {
    const user = await backendService.getSessionUser(req.headers.cookie || null);
    const category = ARTICLE_CATEGORIES.includes(req.query.category)
      ? req.query.category
      : 'general';
    const news = await newsService.getNewsByCategory(category);
    res.render('articles', {
      user,
      category,
      articles: news.articles || [],
      initialArticleCount: INITIAL_ARTICLE_COUNT,
    });
  } catch (error) {
    console.error('Articles render error:', error.message);
    res.status(502).render('articles', {
      user: null,
      category: ARTICLE_CATEGORIES.includes(req.query.category)
        ? req.query.category
        : 'general',
      articles: [],
      initialArticleCount: INITIAL_ARTICLE_COUNT,
      loadError: error.message || 'Unable to load articles',
    });
  }
}

module.exports = {
  renderHome,
  renderArticles,
};
