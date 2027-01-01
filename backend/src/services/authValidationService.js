const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_BCRYPT_PASSWORD_BYTES = 72;

function isValidPassword(password) {
  return (
    typeof password === 'string' &&
    password.length >= 12 &&
    Buffer.byteLength(password, 'utf8') <= MAX_BCRYPT_PASSWORD_BYTES
  );
}

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function validateEmailAddress(email) {
  const normalizedEmail = typeof email === 'string' ? normalizeEmail(email) : '';
  return {
    email: normalizedEmail,
    valid: EMAIL_PATTERN.test(normalizedEmail) && normalizedEmail.length <= 100,
  };
}

function validateRegistrationInput(input = {}) {
  const { name, email, password } = input || {};
  const errors = {};
  const normalizedName = typeof name === 'string' ? name.trim() : '';
  const emailValidation = validateEmailAddress(email);

  if (!normalizedName || normalizedName.length > 255) {
    errors.name = 'Name is required and must be 255 characters or fewer';
  }
  if (!emailValidation.valid) {
    errors.email = 'A valid email address is required';
  }
  if (!isValidPassword(password)) {
    errors.password = 'Password must be at least 12 characters and at most 72 UTF-8 bytes';
  }

  return { errors, name: normalizedName, email: emailValidation.email };
}

function validateLoginInput(input = {}) {
  const { email, password } = input || {};
  const errors = {};
  const emailValidation = validateEmailAddress(email);

  if (!emailValidation.valid) {
    errors.email = 'A valid email address is required';
  }
  if (!isValidPassword(password)) {
    errors.password = 'Password must be at least 12 characters and at most 72 UTF-8 bytes';
  }

  return { errors, email: emailValidation.email };
}

module.exports = {
  normalizeEmail,
  validateEmailAddress,
  validateRegistrationInput,
  validateLoginInput,
};
