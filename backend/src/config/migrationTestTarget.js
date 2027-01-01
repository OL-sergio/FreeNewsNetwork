const MIGRATION_TEST_DATABASE = 'fnn_migration_test';
const ALLOWED_MIGRATION_TEST_HOSTS = new Set([
  'localhost',
  '127.0.0.1',
  '::1',
  '[::1]',
]);

function validateMigrationTestTarget(databaseUrl) {
  let parsedUrl;
  try {
    parsedUrl = new URL(databaseUrl);
  } catch {
    throw new Error('MIGRATION_TEST_DATABASE_URL must be a valid PostgreSQL URL.');
  }

  if (!['postgres:', 'postgresql:'].includes(parsedUrl.protocol)) {
    throw new Error('MIGRATION_TEST_DATABASE_URL must use the PostgreSQL protocol.');
  }

  const databaseName = decodeURIComponent(parsedUrl.pathname.replace(/^\//, ''));
  if (databaseName !== MIGRATION_TEST_DATABASE) {
    throw new Error(`Migration validation only runs against the ${MIGRATION_TEST_DATABASE} database.`);
  }

  if (!ALLOWED_MIGRATION_TEST_HOSTS.has(parsedUrl.hostname.toLowerCase())) {
    throw new Error('Migration validation only runs against a local PostgreSQL host.');
  }

  return parsedUrl;
}

module.exports = {
  ALLOWED_MIGRATION_TEST_HOSTS,
  MIGRATION_TEST_DATABASE,
  validateMigrationTestTarget,
};
