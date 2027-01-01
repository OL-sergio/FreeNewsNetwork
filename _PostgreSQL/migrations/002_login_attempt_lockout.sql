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
