const axios = require('axios');

const { backendUrl } = require('../config/environment');
const sessionService = require('./sessionService');

function extractCookie(response) {
  return sessionService.cookieValueFrom(response.headers && response.headers['set-cookie']);
}

async function login(email, password) {
  try {
    const response = await axios.post(
      `${backendUrl}/api/auth/login`,
      { email, password },
      { timeout: 10000 },
    );
    return { status: 'ok', cookie: extractCookie(response), ...response.data };
  } catch (error) {
    const data = error.response && error.response.data;
    return {
      status: 'error',
      code: data && data.code,
      message: data && data.message,
      fields: data && data.fields,
      retryAfterMs: data && data.retryAfterMs,
      remainingAttempts: data && data.remainingAttempts,
    };
  }
}

async function getLoginLockStatus(email) {
  const response = await axios.get(`${backendUrl}/api/auth/login-status`, {
    params: { email },
    timeout: 10000,
  });
  return response.data;
}

async function register(name, email, password) {
  try {
    const response = await axios.post(
      `${backendUrl}/api/auth/register`,
      { name, email, password },
      { timeout: 10000 },
    );
    if (response.status !== 202 || response.data?.status !== 'accepted') {
      return {
        status: 'error',
        message: response.data?.message || 'Registration failed',
        code: response.data?.code,
        fields: response.data?.fields,
      };
    }

    return { status: 'accepted', message: response.data.message };
  } catch (error) {
    const data = error.response && error.response.data;
    return {
      status: 'error',
      code: data && data.code,
      message: data && data.message,
      fields: data && data.fields,
    };
  }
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

module.exports = { login, getLoginLockStatus, register, logout, getTokenFromResponse };
