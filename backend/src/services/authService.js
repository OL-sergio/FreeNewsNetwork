const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const BCRYPT_ROUNDS = 12;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function validateRegistrationInput({ name, email, password }) {
  const errors = {};
  const normalizedName = typeof name === 'string' ? name.trim() : '';
  const normalizedEmail = typeof email === 'string' ? normalizeEmail(email) : '';

  if (!normalizedName || normalizedName.length > 255) {
    errors.name = 'Name is required and must be 255 characters or fewer';
  }
  if (!EMAIL_PATTERN.test(normalizedEmail) || normalizedEmail.length > 100) {
    errors.email = 'A valid email address is required';
  }
  if (typeof password !== 'string' || password.length < 12 || password.length > 128) {
    errors.password = 'Password must be between 12 and 128 characters';
  }

  return { errors, name: normalizedName, email: normalizedEmail };
}

function validateLoginInput({ email, password }) {
  const errors = {};
  const normalizedEmail = typeof email === 'string' ? normalizeEmail(email) : '';

  if (!EMAIL_PATTERN.test(normalizedEmail) || normalizedEmail.length > 100) {
    errors.email = 'A valid email address is required';
  }
  if (typeof password !== 'string' || password.length < 12 || password.length > 128) {
    errors.password = 'Password must be between 12 and 128 characters';
  }

  return { errors, email: normalizedEmail };
}

async function loginUser({ query, input, jwtConfig }) {
  const validation = validateLoginInput(input);
  if (Object.keys(validation.errors).length > 0) {
    return { kind: 'validation_error', errors: validation.errors };
  }
  if (!jwtConfig || !jwtConfig.secret) {
    throw new Error('JWT_ACCESS_SECRET is not configured');
  }

  const { email } = validation;
  const existing = await query(
    'SELECT user_id, user_name, user_email, password_hash FROM users WHERE user_email = $1 LIMIT 1',
    [email],
  );
  const user = existing.rows[0];
  if (!user) {
    return { kind: 'invalid_credentials' };
  }

  const passwordMatches = await bcrypt.compare(input.password, user.password_hash);
  if (!passwordMatches) {
    return { kind: 'invalid_credentials' };
  }

  // Keep the login record current; create it if it is missing (legacy users).
  await query(
    `INSERT INTO users_login_data (user_id, last_login_at)
     VALUES ($1, NOW())
     ON CONFLICT (user_id)
     DO UPDATE SET last_login_at = NOW()`,
    [user.user_id],
  );

  return {
    kind: 'success',
    user: {
      user_id: user.user_id,
      user_name: user.user_name,
      user_email: user.user_email,
    },
    accessToken: createAccessToken(user, jwtConfig),
  };
}

function verifyAccessToken(token, jwtConfig) {
  if (!token) {
    return { valid: false, error: 'No token provided' };
  }
  try {
    const decoded = jwt.verify(token, jwtConfig.secret, {
      issuer: jwtConfig.issuer,
      audience: jwtConfig.audience,
      algorithms: ['HS256'],
    });
    return { valid: true, decoded };
  } catch (error) {
    return { valid: false, error: error.message };
  }
}

function createAccessToken(user, { secret, issuer, audience, expiresIn }) {
  if (!secret) {
    throw new Error('JWT_ACCESS_SECRET is not configured');
  }

  return jwt.sign(
    { sub: String(user.user_id), email: user.user_email },
    secret,
    {
      algorithm: 'HS256',
      issuer,
      audience,
      expiresIn,
    },
  );
}

class DuplicateRegistrationError extends Error {
  constructor() {
    super('Duplicate registration');
    this.code = 'DUPLICATE_REGISTRATION';
  }
}

async function registerUser({ query, transaction, input, jwtConfig }) {
  const validation = validateRegistrationInput(input);
  if (Object.keys(validation.errors).length > 0) {
    return { kind: 'validation_error', errors: validation.errors };
  }
  if (!jwtConfig || !jwtConfig.secret) {
    throw new Error('JWT_ACCESS_SECRET is not configured');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const email = validation.email;
  const name = validation.name;
  const createUser = async (runQuery) => {
    const existing = await runQuery(
      'SELECT user_id FROM users WHERE user_email = $1 LIMIT 1',
      [email],
    );
    if (existing.rows.length > 0) {
      throw new DuplicateRegistrationError();
    }

    const inserted = await runQuery(
      `INSERT INTO users (user_name, user_email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING user_id, user_name, user_email, status`,
      [name, email, passwordHash],
    );
    const user = inserted.rows[0];

    await runQuery(
      `INSERT INTO users_registration_data (user_id)
       VALUES ($1)`,
      [user.user_id],
    );
    // Registration counts as the first login, so seed the login record too.
    await runQuery(
      `INSERT INTO users_login_data (user_id, last_login_at)
       VALUES ($1, NOW())`,
      [user.user_id],
    );
    return user;
  };

  try {
    let user;
    if (transaction) {
      user = await transaction(createUser);
    } else {
      await query('BEGIN');
      try {
        user = await createUser(query);
        await query('COMMIT');
      } catch (error) {
        await query('ROLLBACK').catch(() => undefined);
        throw error;
      }
    }

    return {
      kind: 'success',
      user,
      accessToken: createAccessToken(user, jwtConfig),
    };
  } catch (error) {
    if (error.code === '23505' || error.code === 'DUPLICATE_REGISTRATION') {
      return { kind: 'conflict', message: 'Unable to register with those details' };
    }
    throw error;
  }
}

module.exports = {
  registerUser,
  loginUser,
  verifyAccessToken,
  validateRegistrationInput,
};
