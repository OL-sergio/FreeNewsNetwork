const {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  createSavedArticleModel,
} = require('../model/savedArticleModel');
const { isHttpUrl, normalizeArticle } = require('../services/savedArticleValidationService');

function getUserId(req, res) {
  const userId = Number(req.user && req.user.sub);
  if (!Number.isSafeInteger(userId) || userId < 1) {
    res.status(401).json({
      status: 'error',
      code: 'UNAUTHORIZED',
      message: 'A valid account session is required',
    });
    return null;
  }
  return userId;
}

function createSavedArticleController({ query, transaction }) {
  const savedArticleModel = createSavedArticleModel({ query, transaction });

  async function save(req, res) {
    const userId = getUserId(req, res);
    if (!userId) return;

    const article = normalizeArticle(req.body && req.body.article);
    if (!article) {
      return res.status(400).json({
        status: 'error',
        code: 'INVALID_ARTICLE',
        message: 'A valid article is required',
      });
    }

    try {
      await savedArticleModel.save(userId, article);
      return res.status(200).json({ status: 'ok', saved: true });
    } catch (error) {
      console.error('Saving article failed:', error.message);
      return res.status(500).json({
        status: 'error',
        code: 'SAVED_ARTICLE_UNAVAILABLE',
        message: 'Unable to save this article right now',
      });
    }
  }

  async function getSavedStatus(req, res) {
    const userId = getUserId(req, res);
    if (!userId) return;

    const articleUrl = req.query.url;
    if (!isHttpUrl(articleUrl) || articleUrl.length > 2048) {
      return res.status(400).json({
        status: 'error',
        code: 'INVALID_ARTICLE_URL',
        message: 'A valid article URL is required',
      });
    }

    try {
      const saved = await savedArticleModel.isSaved(userId, articleUrl);
      return res.json({ status: 'ok', saved });
    } catch (error) {
      console.error('Loading saved article status failed:', error.message);
      return res.status(500).json({
        status: 'error',
        code: 'SAVED_ARTICLE_UNAVAILABLE',
        message: 'Unable to load saved article status right now',
      });
    }
  }

  async function list(req, res) {
    const userId = getUserId(req, res);
    if (!userId) return;

    const rawLimit = req.query.limit;
    const limit = rawLimit === undefined ? DEFAULT_PAGE_SIZE : Number(rawLimit);
    const rawCursor = req.query.cursor;
    const cursor = rawCursor === undefined ? null : Number(rawCursor);
    if (
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > MAX_PAGE_SIZE ||
      (rawCursor !== undefined &&
        (!/^[1-9]\d*$/.test(rawCursor) || !Number.isSafeInteger(cursor)))
    ) {
      return res.status(400).json({
        status: 'error',
        code: 'INVALID_PAGINATION',
        message: `Use a limit from 1 to ${MAX_PAGE_SIZE} and a positive integer cursor`,
      });
    }

    try {
      const startedAt = Date.now();
      const page = await savedArticleModel.listForUser(userId, { cursor, limit });
      console.info(JSON.stringify({
        event: 'saved_articles_list',
        durationMs: Date.now() - startedAt,
        count: page.articles.length,
        hasMore: page.pagination.hasMore,
      }));
      return res.json({ status: 'ok', ...page });
    } catch (error) {
      console.error('Loading saved articles failed:', error.message);
      return res.status(500).json({
        status: 'error',
        code: 'SAVED_ARTICLE_UNAVAILABLE',
        message: 'Unable to load your saved articles right now',
      });
    }
  }

  async function remove(req, res) {
    const userId = getUserId(req, res);
    if (!userId) return;

    const articleUrl = req.query.url;
    if (!isHttpUrl(articleUrl) || articleUrl.length > 2048) {
      return res.status(400).json({
        status: 'error',
        code: 'INVALID_ARTICLE_URL',
        message: 'A valid article URL is required',
      });
    }

    try {
      await savedArticleModel.remove(userId, articleUrl);
      return res.json({ status: 'ok', saved: false });
    } catch (error) {
      console.error('Removing saved article failed:', error.message);
      return res.status(500).json({
        status: 'error',
        code: 'SAVED_ARTICLE_UNAVAILABLE',
        message: 'Unable to remove this saved article right now',
      });
    }
  }

  return { save, getSavedStatus, list, remove };
}

module.exports = { createSavedArticleController };
