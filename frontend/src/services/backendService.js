const axios = require('axios');

const { backendUrl } = require('../config/environment');

async function getHealth() {
  return axios.get(`${backendUrl}/health`, {
    timeout: 5000,
  });
}

function getBackendUrl() {
  return backendUrl;
}

function articleRequest(method, cookie, options = {}) {
  const headers = cookie ? { Cookie: cookie } : {};
  return axios.request({
    method,
    url: `${backendUrl}/api/articles/saved`,
    timeout: 5000,
    headers,
    ...options,
  });
}

function saveArticle(article, cookie) {
  return articleRequest('post', cookie, { data: { article } });
}

function getSavedArticleStatus(articleUrl, cookie) {
  return articleRequest('get', cookie, { params: { url: articleUrl } });
}

function getSavedArticles(cookie, params = {}) {
  return axios.get(`${backendUrl}/api/articles/saved/list`, {
    timeout: 5000,
    headers: cookie ? { Cookie: cookie } : {},
    params,
  });
}

function removeSavedArticle(articleUrl, cookie) {
  return articleRequest('delete', cookie, { params: { url: articleUrl } });
}

// Resolves the logged-in user from the HttpOnly session cookie.
// Returns null when the cookie is missing, expired, or revoked.
async function getSessionUser(cookie) {
  if (!cookie) return null;
  try {
    const response = await axios.get(`${backendUrl}/api/auth/session`, {
      timeout: 5000,
      headers: { Cookie: cookie },
    });
    return response.data && response.data.user ? response.data.user : null;
  } catch (error) {
    return null;
  }
}

module.exports = {
  getHealth,
  getBackendUrl,
  getSessionUser,
  saveArticle,
  getSavedArticleStatus,
  getSavedArticles,
  removeSavedArticle,
};
