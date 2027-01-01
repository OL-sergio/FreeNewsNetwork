const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const script = fs.readFileSync(
  path.join(__dirname, '../public/js/api-fallback.js'),
  'utf8',
);

function createHarness(fetchImplementation) {
  const renderedNodes = [];
  let reloads = 0;
  const windowObject = {
    location: {
      href: 'http://localhost:3000/',
      origin: 'http://localhost:3000',
      reload() {
        reloads += 1;
      },
    },
    fetch: fetchImplementation,
  };
  const documentObject = {
    title: 'Free News Network',
    body: {
      replaceChildren(...nodes) {
        renderedNodes.splice(0, renderedNodes.length, ...nodes);
      },
    },
    createElement(tagName) {
      return {
        tagName,
        children: [],
        attributes: {},
        style: { cssText: '' },
        setAttribute(name, value) {
          this.attributes[name] = value;
        },
        addEventListener(eventName, callback) {
          if (eventName === 'click') this.click = callback;
        },
        append(...nodes) {
          this.children.push(...nodes);
        },
      };
    },
  };

  vm.runInNewContext(script, { window: windowObject, document: documentObject, URL });
  return { windowObject, documentObject, renderedNodes, getReloads: () => reloads };
}

test('API server errors replace the current page with a 503 fallback', async () => {
  const harness = createHarness(async () => ({ status: 503 }));

  const response = await harness.windowObject.fetch('/api/news/category');

  assert.equal(response.status, 503);
  assert.equal(harness.documentObject.title, 'Service Unavailable | Free News Network');
  assert.equal(harness.renderedNodes[0].attributes.role, 'alert');
  assert.equal(harness.renderedNodes[0].children[0].children[0].textContent, '503');
});

test('API network failures show the fallback and preserve the rejected request', async () => {
  const networkError = new Error('API is offline');
  const harness = createHarness(async () => {
    throw networkError;
  });

  await assert.rejects(harness.windowObject.fetch('/api/articles/saved'), networkError);
  assert.equal(harness.renderedNodes.length, 1);
  assert.equal(harness.renderedNodes[0].children[0].children[3].textContent, 'Try again');
  harness.renderedNodes[0].children[0].children[3].click();
  assert.equal(harness.getReloads(), 1);
});

test('non-API server errors do not replace the page', async () => {
  const harness = createHarness(async () => ({ status: 503 }));

  await harness.windowObject.fetch('/about');

  assert.equal(harness.renderedNodes.length, 0);
  assert.equal(harness.documentObject.title, 'Free News Network');
});
