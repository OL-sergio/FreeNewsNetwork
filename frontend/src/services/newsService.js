const axios = require('axios');
const { createRequestCache } = require('./requestCache');

const newsApiUrl = 'https://newsapi.org/v2/top-headlines';
const popularNewsApiUrl = 'https://newsapi.org/v2/everything';
const newsCache = createRequestCache({
  ttlMs: 60 * 1000,
  maxEntries: 100,
  onEvent: (event) => console.info(JSON.stringify({
    event: 'news_cache',
    result: event,
  })),
});

function getApiKey() {
  const apiKey = process.env.NEWS_API_KEY;

  if (!apiKey) {
    const error = new Error('NEWS_API_KEY is not configured');
    error.status = 503;
    throw error;
  }

  return apiKey;
}

function dateDaysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
}

function cacheKey(endpoint, params) {
  return `${endpoint}:${JSON.stringify(
    Object.keys(params).sort().map((key) => [key, params[key]]),
  )}`;
}

function fetchNews(endpoint, url, params, articleLimit) {
  const apiKey = getApiKey();
  return newsCache.get(cacheKey(endpoint, params), async () => {
    const startedAt = Date.now();
    try {
      const response = await axios.get(url, {
        params: { ...params, apiKey },
        timeout: 10000,
      });
      console.info(JSON.stringify({
        event: 'newsapi_request',
        endpoint,
        durationMs: Date.now() - startedAt,
        status: 'success',
      }));
      return {
        ...response.data,
        articles: Array.isArray(response.data.articles)
          ? response.data.articles.slice(0, articleLimit)
          : [],
      };
    } catch (error) {
      console.error(JSON.stringify({
        event: 'newsapi_request',
        endpoint,
        durationMs: Date.now() - startedAt,
        status: 'failure',
        upstreamStatus: error.response && error.response.status,
        errorCode: error.code,
      }));
      throw error;
    }
  });
}

function getNewsByCategory(category = 'general') {
  return fetchNews(
    `category:${category}`,
    newsApiUrl,
    { country: 'us', category, pageSize: 100 },
    100,
  );
}

function getTopHeadlines() {
  return fetchNews('top-headlines', newsApiUrl, { country: 'us' }, 8);
}

function getTopNewsStory() {
  const today7Date = dateDaysAgo(7);
  const todayDate = dateDaysAgo(1);
  return fetchNews(
    'top-story',
    popularNewsApiUrl,
    { q: 'us', to: todayDate, from: today7Date, sortBy: 'popularity' },
    1,
  );
}

function getMostViewedNews() {
  const todayDate = dateDaysAgo(1);
  return fetchNews(
    'most-viewed',
    popularNewsApiUrl,
    { q: 'us', from: todayDate, to: todayDate, sortBy: 'popularity' },
    3,
  );
}

function getPopularNews() {
  const todayDate = dateDaysAgo(1);
  return fetchNews(
    'popular',
    popularNewsApiUrl,
    { q: 'us', from: todayDate, to: todayDate },
    3,
  );
}

module.exports = {
  getTopHeadlines,
  getPopularNews,
  getMostViewedNews,
  getTopNewsStory,
  getNewsByCategory,
  getCacheStats: newsCache.getStats,
};
