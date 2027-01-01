const SESSION_COOKIE_NAME = 'fnn_session';
const SESSION_COOKIE_MAX_AGE_MS = 1000 * 60 * 60 * 12; // 12 hours

function secureCookie() {
  return process.env.NODE_ENV === 'production';
}

function cookieValueFrom(setCookieHeader) {
  if (!setCookieHeader) return null;
  const cookies = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  const match = cookies.find((cookie) => cookie.startsWith(`${SESSION_COOKIE_NAME}=`));
  return match ? match.split(';')[0] : null;
}

function setSessionCookie(res, setCookieHeader) {
  const value = cookieValueFrom(setCookieHeader);
  if (!value) return;
  // Use index to split strictly at the first '=' to handle values that may contain '='
  const index = value.indexOf('=');
  const sessionValue = index === -1 ? '' : value.slice(index + 1);
  
  res.cookie(SESSION_COOKIE_NAME, sessionValue, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_COOKIE_MAX_AGE_MS,
    secure: secureCookie(),
  });
}

function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE_NAME, {
    path: '/',
    secure: secureCookie(),
  });
}

module.exports = { SESSION_COOKIE_NAME, cookieValueFrom, setSessionCookie, clearSessionCookie };