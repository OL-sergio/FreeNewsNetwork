(function installApiFallback(windowObject, documentObject) {
  if (!windowObject || !documentObject) return;

  const originalFetch = windowObject.fetch.bind(windowObject);
  let fallbackShown = false;

  function showFallback() {
    if (fallbackShown || !documentObject.body) return;
    fallbackShown = true;
    documentObject.title = 'Service Unavailable | Free News Network';

    const main = documentObject.createElement('main');
    main.setAttribute('role', 'alert');
    main.style.cssText =
      'min-height:100vh;display:flex;align-items:center;justify-content:center;padding:2rem;font-family:Arial,sans-serif;background:#f8f9fa;color:#212529;text-align:center';

    const section = documentObject.createElement('section');
    section.style.maxWidth = '760px';

    const code = documentObject.createElement('p');
    code.textContent = '503';
    code.style.cssText = 'font-size:clamp(4rem,12vw,8rem);font-weight:700;color:#0d6efd;margin:0';

    const heading = documentObject.createElement('h1');
    heading.textContent = 'Service Unavailable';
    heading.style.cssText = 'font-size:clamp(1.75rem,5vw,3rem);margin:0.5rem 0';

    const message = documentObject.createElement('p');
    message.textContent =
      'The service is temporarily unavailable. Please try again shortly.';
    message.style.cssText = 'font-size:1.15rem;line-height:1.6';

    const retry = documentObject.createElement('button');
    retry.type = 'button';
    retry.textContent = 'Try again';
    retry.style.cssText =
      'padding:0.7rem 1.2rem;border:0;border-radius:0.35rem;background:#0d6efd;color:#fff;font-size:1rem;cursor:pointer';
    retry.addEventListener('click', () => windowObject.location.reload());

    section.append(code, heading, message, retry);
    main.append(section);
    documentObject.body.replaceChildren(main);
  }

  function isApiRequest(input) {
    const requestUrl = typeof input === 'string' ? input : input && input.url;
    if (!requestUrl) return false;

    try {
      const url = new URL(requestUrl, windowObject.location.href);
      return url.origin === windowObject.location.origin && url.pathname.startsWith('/api/');
    } catch {
      return false;
    }
  }

  windowObject.fetch = async function fetchWithApiFallback(input, init) {
    const isApi = isApiRequest(input);
    try {
      const response = await originalFetch(input, init);
      if (isApi && response.status >= 500) showFallback();
      return response;
    } catch (error) {
      if (isApi) showFallback();
      throw error;
    }
  };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
