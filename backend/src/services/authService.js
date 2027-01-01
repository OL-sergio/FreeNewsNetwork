const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { createUserModel } = require('../model/userModel');
const {
  validateRegistrationInput,
  validateLoginInput,
} = require('./authValidationService');

const BCRYPT_ROUNDS = 12;

async function loginUser({ query, input, jwtConfig }) {
  const validation = validateLoginInput(input);
  if (Object.keys(validation.errors).length > 0) {
    return { kind: 'validation_error', errors: validation.errors };
  }
  if (!jwtConfig || !jwtConfig.secret) {
    throw new Error('JWT_ACCESS_SECRET is not configured');
  }

  const { email } = validation;
  const userModel = createUserModel({ query });
  const existing = await userModel.findByEmail(email);
  const user = existing.rows[0];
  if (!user) {
    return { kind: 'invalid_credentials' };
  }

  const passwordMatches = await bcrypt.compare(input.password, user.password_hash);
  if (!passwordMatches) {
    return { kind: 'invalid_credentials' };
  }

  // Keep the optional login record current; create it on the first successful login.
  await userModel.recordLogin(user.user_id);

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

async function registerUser({ query, transaction, input }) {
  const validation = validateRegistrationInput(input);
  if (Object.keys(validation.errors).length > 0) {
    return { kind: 'validation_error', errors: validation.errors };
  }
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const email = validation.email;
  const name = validation.name;
  const userModel = createUserModel({ query });
  const createUser = async (runQuery) => {
    const existing = await userModel.findUserIdByEmail(email, runQuery);
    if (existing.rows.length > 0) {
      throw new DuplicateRegistrationError();
    }

    return userModel.createAccount({ name, email, passwordHash }, runQuery);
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

    return { kind: 'success' };
  } catch (error) {
    if (
      error.code === '23505' ||
      error.code === 'DUPLICATE_REGISTRATION'
    ) {
      return { kind: 'conflict' };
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
