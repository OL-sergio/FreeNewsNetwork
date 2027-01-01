const assert = require('node:assert/strict');
const { test } = require('node:test');
const axios = require('axios');

const newsService = require('../src/services/newsService');

test('news service caches successful category responses and caps returned articles', async () => {
  const originalGet = axios.get;
  const previousApiKey = process.env.NEWS_API_KEY;
  let calls = 0;
  process.env.NEWS_API_KEY = 'test-api-key';
  axios.get = async (_url, options) => {
    calls += 1;
    assert.equal(options.timeout, 10000);
    assert.equal(options.params.apiKey, 'test-api-key');
    return {
      data: {
        status: 'ok',
        articles: Array.from({ length: 110 }, (_, index) => ({ title: `${index}` })),
      },
    };
  };

  try {
    const first = await newsService.getNewsByCategory('business');
    const second = await newsService.getNewsByCategory('business');
    assert.equal(calls, 1);
    assert.equal(first.articles.length, 100);
    assert.deepEqual(second, first);
  } finally {
    axios.get = originalGet;
    if (previousApiKey === undefined) delete process.env.NEWS_API_KEY;
    else process.env.NEWS_API_KEY = previousApiKey;
  }
});
