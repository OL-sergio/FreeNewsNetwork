const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

test('sign-in lockout shows a live countdown and re-enables the form at expiry', () => {
  let now = 1000;
  let countdownTick;
  const elements = {
    signUp: { addEventListener() {} },
    signIn: { addEventListener() {} },
    container: { classList: { add() {}, remove() {} } },
    'login-email': { value: 'user@example.com', addEventListener() {} },
    'login-submit': { disabled: false },
    'login-lockout': {
      dataset: { retryAfterMs: '300000' },
      hidden: true,
      textContent: '',
    },
    'login-attempts': {
      dataset: { remainingAttempts: '' },
      hidden: true,
      textContent: '',
    },
  };
  const loginForm = { addEventListener() {} };
  const context = {
    Date: { now: () => now },
    document: {
      getElementById: (id) => elements[id],
      querySelector: () => loginForm,
      querySelectorAll: () => [],
    },
    window: {
      clearInterval() {},
      clearTimeout() {},
      setInterval(callback) {
        countdownTick = callback;
        return 1;
      },
      setTimeout() {
        return 1;
      },
    },
    fetch: async () => {
      throw new Error('Initial server countdown should not need a status request');
    },
    console,
  };
  const source = fs.readFileSync(
    path.join(__dirname, '..', 'public', 'js', 'dom-auth.js'),
    'utf8',
  );

  vm.runInNewContext(source, context);
  assert.equal(elements['login-lockout'].hidden, false);
  assert.match(elements['login-lockout'].textContent, /05:00/);
  assert.equal(elements['login-submit'].disabled, true);

  now += 1000;
  countdownTick();
  assert.match(elements['login-lockout'].textContent, /04:59/);

  now += 299000;
  countdownTick();
  assert.equal(elements['login-submit'].disabled, false);
  assert.equal(elements['login-lockout'].textContent, 'You can try signing in again now.');
});
