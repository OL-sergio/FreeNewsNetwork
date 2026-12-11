const axios = require('axios');

const { backendUrl } = require('../config/environment');
const sessionService = require('./sessionService');

function extractCookie(response) {
  return sessionService.cookieValueFrom(response.headers && response.headers['set-cookie']);
}

async function login(email, password) {
  const response = await axios.post(
    `${backendUrl}/api/auth/login`,
    { email, password },
    { timeout: 10000 },
  );
  return { status: 'ok', cookie: extractCookie(response), ...response.data };
}

async function register(name, email, password) {
  const response = await axios.post(
    `${backendUrl}/api/auth/register`,
    { name, email, password },
    { timeout: 10000 },
  );
  return { status: 'created', cookie: extractCookie(response), ...response.data };
}

async function logout(cookie) {
  if (!cookie) return { status: 'ok' };
  try {
    await axios.post(
      `${backendUrl}/api/auth/logout`,
      {},
      { timeout: 10000, headers: { Cookie: cookie } },
    );
  } catch (error) {
    // Cookie revocation on the backend is best-effort; the client still
    // clears its copy of the session cookie.
    console.error('Backend logout request failed:', error.message);
  }
  return { status: 'ok' };
}

function getTokenFromResponse(response) {
  return response.accessToken || null;
}

module.exports = { login, register, logout, getTokenFromResponse };
