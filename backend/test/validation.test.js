const assert = require('node:assert/strict');
const { test } = require('node:test');

const {
  validateLoginInput,
  validateRegistrationInput,
} = require('../src/services/authValidationService');
const {
  isHttpUrl,
  normalizeArticle,
} = require('../src/services/savedArticleValidationService');

test('auth validators normalize valid input and safely reject missing data', () => {
  assert.deepEqual(
    validateRegistrationInput({
      name: ' Test User ',
      email: ' USER@Example.COM ',
      password: 'a-secure-password',
    }),
    {
      errors: {},
      name: 'Test User',
      email: 'user@example.com',
    },
  );
  assert.deepEqual(validateLoginInput(null), {
    errors: {
      email: 'A valid email address is required',
      password: 'Password must be at least 12 characters and at most 72 UTF-8 bytes',
    },
    email: '',
  });
  assert.equal(validateRegistrationInput().errors.name, 'Name is required and must be 255 characters or fewer');
});

test('auth validators reject passwords that exceed bcrypt’s 72-byte input limit', () => {
  const overLimitPassword = `${'a'.repeat(72)}x`;
  assert.equal(
    validateRegistrationInput({
      name: 'Test User',
      email: 'user@example.com',
      password: overLimitPassword,
    }).errors.password,
    'Password must be at least 12 characters and at most 72 UTF-8 bytes',
  );
  assert.equal(
    validateLoginInput({
      email: 'user@example.com',
      password: overLimitPassword,
    }).errors.password,
    'Password must be at least 12 characters and at most 72 UTF-8 bytes',
  );
  assert.equal(
    validateLoginInput({
      email: 'user@example.com',
      password: 'é'.repeat(36),
    }).errors.password,
    undefined,
  );
});

test('saved article validator accepts web URLs and normalizes optional fields', () => {
  assert.equal(isHttpUrl('https://example.com/news'), true);
  assert.equal(isHttpUrl('javascript:alert(1)'), false);
  assert.equal(isHttpUrl(undefined, true), true);

  assert.deepEqual(
    normalizeArticle({
      title: 'News',
      url: 'https://example.com/news',
      content: 'Article content',
    }),
    {
      title: 'News',
      author: '',
      description: '',
      content: 'Article content',
      contentIsExcerpt: false,
      url: 'https://example.com/news',
      urlToImage: '',
      publishedAt: '',
      source: { name: 'Unknown source' },
    },
  );
});

test('saved article validator rejects invalid URLs and bounds article fields', () => {
  assert.equal(normalizeArticle({ title: 'Unsafe', url: 'javascript:alert(1)' }), null);
  assert.equal(
    normalizeArticle({ title: 'News', url: 'https://example.com', urlToImage: 'file:///image.png' }),
    null,
  );
  const article = normalizeArticle({
    title: 'News',
    url: 'https://example.com',
    author: 'a'.repeat(300),
  });
  assert.equal(article.author.length, 255);
});
