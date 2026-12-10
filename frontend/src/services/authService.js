const axios = require('axios');

const { backendUrl } = require('../config/environment');

async function login(email, password) {
  const response = await axios.post(
    `${backendUrl}/api/auth/login`,
    { email, password },
    { timeout: 10000 },
  );
  return { status: 'ok', ...response.data };
}

async function register(name, email, password) {
  const response = await axios.post(
    `${backendUrl}/api/auth/register`,
    { name, email, password },
    { timeout: 10000 },
  );
  return { status: 'created', ...response.data };
}

function getTokenFromResponse(response) {
  return response.accessToken || null;
}

module.exports = { login, register, getTokenFromResponse };
