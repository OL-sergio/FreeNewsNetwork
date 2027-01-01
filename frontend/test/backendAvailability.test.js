const assert = require('node:assert/strict');
const { test } = require('node:test');

const backendService = require('../src/services/backendService');
const requireBackendAvailability = require('../src/middleware/backendAvailability');

test('continues normal page requests when backend health succeeds', async () => {
  const originalGetHealth = backendService.getHealth;
  let nextCalled = false;
  backendService.getHealth = async () => ({ status: 200 });

  try {
    await requireBackendAvailability(
      { path: '/about', originalUrl: '/about' },
      {},
      () => { nextCalled = true; },
    );
    assert.equal(nextCalled, true);
  } finally {
    backendService.getHealth = originalGetHealth;
  }
});

test('renders a 503 fallback for page requests when backend health fails', async () => {
  const originalGetHealth = backendService.getHealth;
  let responseStatus = 200;
  let renderedView;
  let renderedLocals;
  backendService.getHealth = async () => {
    throw new Error('backend unavailable');
  };

  const response = {
    status(status) {
      responseStatus = status;
      return this;
    },
    render(view, locals) {
      renderedView = view;
      renderedLocals = locals;
      return this;
    },
  };

  try {
    await requireBackendAvailability(
      { path: '/favorites', originalUrl: '/favorites' },
      response,
      () => assert.fail('next should not be called when backend is unavailable'),
    );
    assert.equal(responseStatus, 503);
    assert.equal(renderedView, 'error-400');
    assert.equal(renderedLocals.statusCode, 503);
    assert.equal(renderedLocals.errorTitle, 'Service Unavailable');
    assert.equal(renderedLocals.backUrl, '/favorites');
  } finally {
    backendService.getHealth = originalGetHealth;
  }
});

test('does not probe backend health for API or bad-request routes', async () => {
  const originalGetHealth = backendService.getHealth;
  let healthChecks = 0;
  let nextCalls = 0;
  backendService.getHealth = async () => {
    healthChecks += 1;
    throw new Error('should not be called');
  };

  try {
    await requireBackendAvailability({ path: '/api/news' }, {}, () => { nextCalls += 1; });
    await requireBackendAvailability({ path: '/error/400' }, {}, () => { nextCalls += 1; });
    assert.equal(healthChecks, 0);
    assert.equal(nextCalls, 2);
  } finally {
    backendService.getHealth = originalGetHealth;
  }
});
