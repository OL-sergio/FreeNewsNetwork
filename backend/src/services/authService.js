const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const BCRYPT_ROUNDS = 12;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// TODO: Save the JWT configuration in a secure way, e.g., using environment variables or a secure vault. For now, we will pass it as an argument to the functions that need it.
// TODO: Consider implementing refresh tokens for better security and user experience. This would involve creating a separate refresh token, storing it securely, and providing an endpoint to exchange it for a new access token when the current one expires.
// TODO: Implement rate limiting and account lockout mechanisms to prevent brute-force attacks on login and registration endpoints. This could involve tracking failed login attempts and temporarily locking accounts after a certain number of failures.
// TODO:  Implement email verification for new user registrations. This would involve sending a verification email with a unique link that the user must click to activate their account. This helps ensure that the email address provided is valid and belongs to the user.
// TODO: Consider implementing multi-factor authentication (MFA) for added security. This could involve sending a one-time code to the user's email or phone number, or using an authenticator app, in addition to the password during login.
// TODO: Implement a password reset mechanism that allows users to securely reset their passwords if they forget them. This could involve sending a password reset link to the user's registered email address, which expires after a certain period of time.
// TODO: Consider implementing a user roles and permissions system to manage access to different parts of the application based on user roles. This could involve defining roles such as admin, editor, and viewer, and restricting access to certain endpoints or features based on the user's role.
// TODO: Implement logging and monitoring for authentication-related events, such as successful logins, failed login attempts, and account lockouts. This can help detect suspicious activity and improve the overall security of the application.
// TODO: Ensure that all sensitive information, such as passwords and tokens, are stored securely and not logged or exposed in any way. This includes using secure storage mechanisms and avoiding logging sensitive data in plaintext.
// TODO: Regularly review and update the authentication and security mechanisms in place to ensure they remain effective against evolving threats. This may involve updating libraries, frameworks, and best practices as needed.
// TODO: Consider implementing a session management system that allows users to view and manage their active sessions, including the ability to log out of specific sessions or all sessions at once. This can help users maintain control over their account security.
// TODO: Implement a mechanism to detect and prevent session hijacking, such as monitoring for unusual activity or IP address changes during a session. This can help protect users from unauthorized access to their accounts.
// TODO: Consider implementing a mechanism to detect and prevent account enumeration attacks, where an attacker attempts to discover valid usernames or email addresses by observing the application's responses to login or registration attempts. This could involve providing generic error messages that do not reveal whether a specific username or email address exists in the system.
// TODO: Implement a mechanism to detect and prevent CSRF (Cross-Site Request Forgery) attacks, which can occur when an attacker tricks a user into performing actions on a website without their knowledge. This could involve using anti-CSRF tokens or same-site cookies to ensure that requests are coming from legitimate sources.
// TODO: Consider implementing a mechanism to detect and prevent XSS (Cross-Site Scripting) attacks, which can occur when an attacker injects malicious scripts into a website. This could involve input validation, output encoding, and using security headers to protect against XSS vulnerabilities.
// TODO: Implement a mechanism to detect and prevent SQL injection attacks, which can occur when an attacker manipulates SQL queries to gain unauthorized access to a database. This could involve using parameterized queries, input validation, and ORM (Object-Relational Mapping) frameworks to protect against SQL injection vulnerabilities.
// TODO: Consider implementing a mechanism to detect and prevent brute-force attacks, where an attacker attempts to guess passwords or other sensitive information by trying many different combinations. This could involve rate limiting, account lockouts, and monitoring for suspicious activity to protect against brute-force attacks.
// TODO: Implement a mechanism to detect and prevent man-in-the-middle (MITM) attacks, where an attacker intercepts and alters communications between two parties. This could involve using HTTPS, certificate pinning, and other security measures to protect against MITM attacks.
// TODO: Consider implementing a mechanism to detect and prevent replay attacks, where an attacker intercepts and reuses valid authentication tokens or credentials to gain unauthorized access. This could involve using nonce values, timestamps, and other security measures to protect against replay attacks.
// TODO: Implement a mechanism to detect and prevent session fixation attacks, where an attacker sets a user's session ID to a known value in order to gain unauthorized access. This could involve regenerating session IDs upon login and using secure cookie attributes to protect against session fixation attacks.
// TODO: Consider implementing a mechanism to detect and prevent clickjacking attacks, where an attacker tricks a user into clicking on something different from what the user perceives, potentially revealing confidential information or allowing control over their computer. This could involve using X-Frame-Options headers and other security measures to protect against clickjacking attacks. 
// TODO: Implement a mechanism to detect and prevent social engineering attacks, where an attacker manipulates individuals into divulging confidential information or performing actions that compromise security. This could involve user education, awareness campaigns, and implementing security policies to protect against social engineering attacks.
// TODO: Adicionar os em falta que não foram salvos na base de dados, como por exemplo, a data de criação do utilizador, a data de atualização do utilizador, o estado do utilizador (ativo/inativo), o tipo de utilizador (admin/normal), entre outros. Estes campos podem ser úteis para fins de auditoria e gestão de utilizadores.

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
