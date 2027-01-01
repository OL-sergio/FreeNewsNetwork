-- Existing table and column names are preserved.
-- The constraints below enforce the intended normalized relationships:
-- users 0..1 users_login_data (created on first successful login)
-- users 1:1 users_registration_data
-- users 1:N favorites
-- favorites 1:1 favorites_content
-- favorites 1:1 favorites_url

CREATE TABLE users (
	user_id SERIAL PRIMARY KEY,
	user_name VARCHAR(255) NOT NULL,
	user_email VARCHAR(100) UNIQUE NOT NULL,
	password_hash VARCHAR(255) NOT NULL,
	status VARCHAR(55) NOT NULL DEFAULT 'active',
	CONSTRAINT users_user_name_not_blank
		CHECK (length(trim(user_name)) > 0),
	CONSTRAINT users_email_lowercase
		CHECK (user_email = lower(user_email))
);

CREATE TABLE users_login_data (
	logged_id SERIAL PRIMARY KEY,
	last_login_at TIMESTAMPTZ,
	update_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	user_id INT UNIQUE NOT NULL,
	CONSTRAINT users_login_data_user_fk
		FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE users_registration_data (
	registration_id SERIAL PRIMARY KEY,
	deleted_at TIMESTAMPTZ,
	create_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	user_id INT UNIQUE NOT NULL,
	CONSTRAINT users_registration_data_user_fk
		FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE favorites (
	favorites_id SERIAL PRIMARY KEY,
	name_type VARCHAR(55),
	author VARCHAR(55),
	publhished VARCHAR(30),
	user_id INT NOT NULL,
	CONSTRAINT favorites_user_fk
		FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE favorites_content (
	content_id SERIAL PRIMARY KEY,
	title VARCHAR(155),
	description VARCHAR(300),
	content_post VARCHAR(10000),
	favorites_id INT UNIQUE NOT NULL,
	CONSTRAINT favorites_content_favorite_fk
		FOREIGN KEY (favorites_id) REFERENCES favorites(favorites_id) ON DELETE CASCADE
);

CREATE TABLE favorites_url (
	url_id SERIAL PRIMARY KEY,
	url VARCHAR(200),
	url_to_image VARCHAR(200),
	favorites_id INT UNIQUE NOT NULL,
	CONSTRAINT favorites_url_favorite_fk
		FOREIGN KEY (favorites_id) REFERENCES favorites(favorites_id) ON DELETE CASCADE
);

CREATE INDEX favorites_user_id_idx
	ON favorites(user_id);

-- Stores only hashed refresh tokens for JWT session rotation and revocation.
-- The raw refresh token must remain in the secure HttpOnly browser cookie.
CREATE TABLE refresh_sessions (
	session_id UUID PRIMARY KEY,
	user_id INT NOT NULL,
	token_hash CHAR(64) UNIQUE NOT NULL,
	token_family_id UUID NOT NULL,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	expires_at TIMESTAMPTZ NOT NULL,
	revoked_at TIMESTAMPTZ,
	replaced_by_session_id UUID,
	CONSTRAINT refresh_sessions_user_fk
		FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
	CONSTRAINT refresh_sessions_replaced_by_fk
		FOREIGN KEY (replaced_by_session_id)
		REFERENCES refresh_sessions(session_id) ON DELETE SET NULL,
	CONSTRAINT refresh_sessions_expiry_check
		CHECK (expires_at > created_at),
	CONSTRAINT refresh_sessions_revocation_check
		CHECK (revoked_at IS NULL OR revoked_at >= created_at)
);

CREATE INDEX refresh_sessions_user_id_idx
	ON refresh_sessions(user_id);

CREATE INDEX refresh_sessions_active_lookup_idx
	ON refresh_sessions(token_hash, expires_at)
	WHERE revoked_at IS NULL;

-- Stores only a normalized-email hash and bounded sign-in lockout state.
CREATE TABLE login_attempts (
	email_hash CHAR(64) PRIMARY KEY
		CHECK (email_hash ~ '^[a-f0-9]{64}$'),
	failed_attempts SMALLINT NOT NULL
		CHECK (failed_attempts BETWEEN 1 AND 5),
	locked_until TIMESTAMPTZ,
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX login_attempts_updated_at_idx
	ON login_attempts(updated_at);

-- update tables
ALTER TABLE favorites
	ALTER COLUMN name_type TYPE VARCHAR(200),
	ALTER COLUMN author TYPE VARCHAR(255),
	ALTER COLUMN publhished TYPE VARCHAR(100);

ALTER TABLE favorites_content
	ALTER COLUMN title TYPE VARCHAR(1000),
	ALTER COLUMN description TYPE VARCHAR(10000),
	ALTER COLUMN content_post TYPE VARCHAR(12000);

ALTER TABLE favorites_content
	ADD COLUMN IF NOT EXISTS content_is_excerpt BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE favorites_url
	ALTER COLUMN url TYPE TEXT,
	ALTER COLUMN url_to_image TYPE TEXT;

ALTER TABLE favorites_url
	ALTER COLUMN url TYPE TEXT,
	ALTER COLUMN url_to_image TYPE TEXT;

CREATE TABLE IF NOT EXISTS login_attempts (
  email_hash CHAR(64) PRIMARY KEY
    CHECK (email_hash ~ '^[a-f0-9]{64}$'),
  failed_attempts SMALLINT NOT NULL
    CHECK (failed_attempts BETWEEN 1 AND 5),
  locked_until TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS login_attempts_updated_at_idx
  ON login_attempts (updated_at);
