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
};
