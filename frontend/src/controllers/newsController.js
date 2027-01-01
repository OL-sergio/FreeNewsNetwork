const newsService = require('../services/newsService');

async function getNewsByCategory(req, res) {
  try {
    const category = req.query.category || 'general';
    const allowedCategories = ['business', 'entertainment', 'general', 'health', 'science', 'sports', 'technology'];

    if (!allowedCategories.includes(category)) {
      return res.status(400).json({ status: 'error', message: 'Invalid news category' });
    }

    const news = await newsService.getNewsByCategory(category);
    return res.json(news);
  } catch (error) {
    const status = error.response?.status || error.status || 502;
    const message = error.response?.data?.message || error.message || 'Unable to load category news';

    console.error(JSON.stringify({
      event: 'news_request_failed',
      endpoint: 'category',
      upstreamStatus: error.response && error.response.status,
      errorCode: error.code,
    }));
    return res.status(status).json({ status: 'error', message });
  }
}

async function getTopHeadlines(req, res) {
  try {
    const news = await newsService.getTopHeadlines();
    res.json(news);
  } catch (error) {
    const status = error.response?.status || error.status || 502;
    const message = error.response?.data?.message || error.message || 'Unable to load news';

    console.error(JSON.stringify({
      event: 'news_request_failed',
      endpoint: 'headlines',
      upstreamStatus: error.response && error.response.status,
      errorCode: error.code,
    }));
    res.status(status).json({ status: 'error', message });
  }
}

async function getTopNewsStory(req, res) {
  try {
    const news = await newsService.getTopNewsStory();
    res.json(news);
  } catch (error) {
    const status = error.response?.status || error.status || 502;
    const message = error.response?.data?.message || error.message || 'Unable to load top news story';
    res.status(status).json({ status: 'error', message });
  }
}

async function getMostViewedNews(req, res) {
  try {
    const news = await newsService.getMostViewedNews();
    res.json(news);
  } catch (error) {
    const status = error.response?.status || error.status || 502;
    const message = error.response?.data?.message || error.message || 'Unable to load most viewed news';
    res.status(status).json({ status: 'error', message });
  }
}

async function getPopularNews(req, res) {
  try {
    const news = await newsService.getPopularNews();
    res.json(news);
  } catch (error) {
    const status = error.response?.status || error.status || 502;
    const message = error.response?.data?.message || error.message || 'Unable to load popular news';

    console.error(JSON.stringify({
      event: 'news_request_failed',
      endpoint: 'popular',
      upstreamStatus: error.response && error.response.status,
      errorCode: error.code,
    }));
    res.status(status).json({ status: 'error', message });
  }
}

module.exports = {
  getTopHeadlines,
  getPopularNews,
  getMostViewedNews,
  getTopNewsStory,
  getNewsByCategory,
};
