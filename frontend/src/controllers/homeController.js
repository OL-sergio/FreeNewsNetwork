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
const MAX_ARTICLE_PAYLOAD_LENGTH = 20000;

function isOptionalWebUrl(value) {
  if (!value) {
    return true;
  }

  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function parseArticlePayload(payload) {
  if (typeof payload !== 'string' || payload.length > MAX_ARTICLE_PAYLOAD_LENGTH) {
    return null;
  }

  let article;
  try {
    article = JSON.parse(payload);
  } catch {
    return null;
  }

  if (
    !article ||
    typeof article !== 'object' ||
    typeof article.title !== 'string' ||
    article.title.length > 1000 ||
    typeof article.url !== 'string' ||
    !article.url ||
    article.url.length > 2048 ||
    !isOptionalWebUrl(article.url) ||
    !isOptionalWebUrl(article.urlToImage)
  ) {
    return null;
  }

  const rawContent = typeof article.content === 'string' ? article.content.slice(0, 12000) : '';
  const contentIsExcerpt = /\[\+\d+\s+chars\]\s*$/.test(rawContent);

  return {
    title: article.title,
    author: typeof article.author === 'string' ? article.author.slice(0, 255) : '',
    description: typeof article.description === 'string' ? article.description.slice(0, 10000) : '',
    content: rawContent.replace(/\s*\[\+\d+\s+chars\]\s*$/, '').trim(),
    contentIsExcerpt,
    url: article.url,
    urlToImage: article.urlToImage || '',
    publishedAt: typeof article.publishedAt === 'string' ? article.publishedAt.slice(0, 100) : '',
    source: {
      name:
        article.source && typeof article.source.name === 'string'
          ? article.source.name.slice(0, 200)
          : 'Unknown source',
    },
  };
}

async function renderHome(req, res) {
  try {
    const user = await backendService.getSessionUser(req.headers.cookie || null);
    // Check for dismissal cookie to prevent re-rendering welcome alert
    const dismissedWelcomeAlert = req.headers.cookie?.includes('dismissed_welcome_alert=1');
    return res.render('index', { user, dismissedWelcomeAlert });
  } catch (error) {
    console.error('Home render error:', error.message);
    return res.render('index', { user: null, dismissedWelcomeAlert: false });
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

async function renderArticle(req, res) {
  const article = parseArticlePayload(req.body.article);

  if (!article) {
    return res.status(400).render('error-400', {
      user: null,
      message: 'The selected article could not be loaded. Please return to the articles list.',
      backUrl: '/articles',
      backLabel: 'Browse articles',
    });
  }

  try {
    const user = await backendService.getSessionUser(req.headers.cookie || null);
    return res.render('view-articles', { user, article, loadError: null });
  } catch (error) {
    console.error('Article detail render error:', error.message);
    return res.status(502).render('view-articles', {
      user: null,
      article,
      loadError: 'Unable to load your account details. The article is still available below.',
    });
  }
}

module.exports = {
  renderHome,
  renderArticles,
  renderArticle,
};
