const signUpButton = document.getElementById('signUp');
const signInButton = document.getElementById('signIn');
const container = document.getElementById('container');

signUpButton.addEventListener('click', () => {
  container.classList.add('right-panel-active');
});

signInButton.addEventListener('click', () => {
  container.classList.remove('right-panel-active');
});

const loginForm = document.querySelector('.sign-in-container form');
const loginEmail = document.getElementById('login-email');
const loginSubmit = document.getElementById('login-submit');
const loginLockout = document.getElementById('login-lockout');
const loginAttempts = document.getElementById('login-attempts');
let lockoutTimer;
let statusRequestTimer;
let statusRequestNumber = 0;

function showLockout(retryAfterMs) {
  window.clearInterval(lockoutTimer);
  if (!Number.isFinite(retryAfterMs) || retryAfterMs <= 0) {
    loginLockout.hidden = true;
    loginSubmit.disabled = false;
    return;
  }

  const expiresAt = Date.now() + retryAfterMs;
  loginLockout.hidden = false;
  loginSubmit.disabled = true;

  const updateClock = () => {
    const secondsLeft = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
    const minutes = Math.floor(secondsLeft / 60).toString().padStart(2, '0');
    const seconds = (secondsLeft % 60).toString().padStart(2, '0');
    loginLockout.textContent = secondsLeft > 0
      ? `Too many failed sign-in attempts. Try again in ${minutes}:${seconds}.`
      : 'You can try signing in again now.';
    loginSubmit.disabled = secondsLeft > 0;
    if (secondsLeft === 0) window.clearInterval(lockoutTimer);
  };

  updateClock();
  lockoutTimer = window.setInterval(updateClock, 1000);
}

function showRemainingAttempts(remainingAttempts) {
  if (remainingAttempts === undefined || remainingAttempts === null || remainingAttempts === '') {
    loginAttempts.hidden = true;
    return;
  }
  const remaining = Number(remainingAttempts);
  if (!Number.isInteger(remaining) || remaining < 0 || remaining > 5) {
    loginAttempts.hidden = true;
    return;
  }
  loginAttempts.textContent = remaining === 1
    ? 'Invalid sign-in attempts remaining before a 5-minute lock: 1.'
    : `Sign-in attempts remaining before a 5-minute lock: ${remaining}.`;
  loginAttempts.hidden = false;
}

async function checkLoginLockout() {
  const email = loginEmail.value.trim();
  const requestNumber = ++statusRequestNumber;
  if (!email) {
    showLockout(0);
    showRemainingAttempts();
    return;
  }

  try {
    const response = await fetch(`/api/auth/login-status?email=${encodeURIComponent(email)}`);
    const result = await response.json();
    if (requestNumber === statusRequestNumber && response.ok) {
      showLockout(result.locked ? Number(result.retryAfterMs) : 0);
      showRemainingAttempts(result.remainingAttempts);
    }
  } catch (error) {
    console.error('Unable to check sign-in lockout status:', error);
  }
}

if (loginForm && loginEmail && loginSubmit && loginLockout && loginAttempts) {
  const initialLockoutMs = Number(loginLockout.dataset.retryAfterMs);
  const attemptsAttribute = loginAttempts.dataset.remainingAttempts;
  const initialAttemptsRemaining = attemptsAttribute === ''
    ? null
    : Number(attemptsAttribute);
  if (initialLockoutMs > 0) {
    showLockout(initialLockoutMs);
    showRemainingAttempts(0);
  } else if (Number.isInteger(initialAttemptsRemaining)) {
    showRemainingAttempts(initialAttemptsRemaining);
    checkLoginLockout();
  } else {
    checkLoginLockout();
  }

  loginEmail.addEventListener('input', () => {
    showLockout(0);
    showRemainingAttempts();
    window.clearTimeout(statusRequestTimer);
    statusRequestTimer = window.setTimeout(checkLoginLockout, 350);
  });

  loginForm.addEventListener('submit', (event) => {
    if (loginSubmit.disabled) event.preventDefault();
  });
}

document.querySelectorAll('.auth-error').forEach((errorMessage) => {
  window.setTimeout(() => {
    errorMessage.classList.add('auth-error-dismissed');
    window.setTimeout(() => errorMessage.remove(), 300);
  }, 9000);
});
