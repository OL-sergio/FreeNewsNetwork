const axios = require('axios');

const newsApiUrl = 'https://newsapi.org/v2/top-headlines';
const popularNewsApiUrl = 'https://newsapi.org/v2/everything';

function getApiKey() {
  const apiKey = process.env.NEWS_API_KEY;

  if (!apiKey) {
    const error = new Error('NEWS_API_KEY is not configured');
    error.status = 503;
    throw error;
  }

  return apiKey;
}

async function getNewsByCategory(category = 'general') {
  const apiKey = getApiKey();

  const response = await axios.get(newsApiUrl, {
    params: {
      country: 'us',
      category,
      pageSize: 100,
      apiKey,
    },
    timeout: 10000,
  });

  return {
    ...response.data,
    articles: Array.isArray(response.data.articles) ? response.data.articles.slice(0, 100) : [],
  };
}

async function getTopHeadlines() {
  const apiKey = getApiKey();

  const response = await axios.get(newsApiUrl, {
    params: {
      country: 'us',
      apiKey,
    },
    timeout: 10000,
  });

  return {
    ...response.data,
    articles: Array.isArray(response.data.articles) ? response.data.articles.slice(0, 8) : [],
  };
}

async function getTopNewsStory() {
  const apiKey = getApiKey();
  const today7Date = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const todayDate = new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const response = await axios.get(popularNewsApiUrl, {
    params: {
      q: 'us',
      to: todayDate,
      from: today7Date,
      sortBy: 'popularity',
      apiKey,
    },
    timeout: 10000,
  });

  return {
    ...response.data,
    articles: Array.isArray(response.data.articles) ? response.data.articles.slice(0, 1) : [],
  };
}

async function getMostViewedNews() {
  const apiKey = getApiKey();
  const todayDate = new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const response = await axios.get(popularNewsApiUrl, {
    params: {
      q: 'us',
      from: todayDate,
      to: todayDate,
      sortBy: 'popularity',
      apiKey,
    },
    timeout: 10000,
  });

  return {
    ...response.data,
    articles: Array.isArray(response.data.articles) ? response.data.articles.slice(0, 3) : [],
  };
}

async function getPopularNews() {
  const apiKey = getApiKey();
  const todayDate = new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  console.log('Fetching popular news for date:', todayDate);

  const response = await axios.get(popularNewsApiUrl, {
    params: {
      q: 'us',
      from: todayDate,
      to: todayDate,
      apiKey,
    },
    timeout: 10000,
  });

  return {
    ...response.data,
    articles: Array.isArray(response.data.articles) ? response.data.articles.slice(0, 3) : [],
  };
}

module.exports = {
  getTopHeadlines,
  getPopularNews,
  getMostViewedNews,
  getTopNewsStory,
  getNewsByCategory,
};
