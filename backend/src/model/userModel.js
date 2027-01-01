function createUserModel({ query }) {
  async function findByEmail(email) {
    return query(
      'SELECT user_id, user_name, user_email, password_hash FROM users WHERE user_email = $1 LIMIT 1',
      [email],
    );
  }

  async function findUserIdByEmail(email, runQuery = query) {
    return runQuery('SELECT user_id FROM users WHERE user_email = $1 LIMIT 1', [email]);
  }

  async function createAccount({ name, email, passwordHash }, runQuery = query) {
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
  }

  async function recordLogin(userId) {
    return query(
      `INSERT INTO users_login_data (user_id, last_login_at)
       VALUES ($1, NOW())
       ON CONFLICT (user_id)
       DO UPDATE
       SET last_login_at = NOW(),
           update_at = NOW()`,
      [userId],
    );
  }

  return {
    findByEmail,
    findUserIdByEmail,
    createAccount,
    recordLogin,
  };
}

module.exports = { createUserModel };
