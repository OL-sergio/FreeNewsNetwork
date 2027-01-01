const test = require('node:test');
const assert = require('node:assert/strict');
const { validateMigrationTestTarget } = require('../src/config/migrationTestTarget');

test('accepts the disposable migration database on loopback', () => {
  const parsedUrl = validateMigrationTestTarget(
    'postgresql://user:password@localhost:5432/fnn_migration_test',
  );

  assert.equal(parsedUrl.hostname, 'localhost');
});

test('rejects a migration database URL targeting a remote host', () => {
  assert.throws(
    () => validateMigrationTestTarget(
      'postgresql://user:password@db.example.com:5432/fnn_migration_test',
    ),
    /local PostgreSQL host/,
  );
});

test('rejects a non-disposable database even when it is local', () => {
  assert.throws(
    () => validateMigrationTestTarget(
      'postgresql://user:password@localhost:5432/free_news_network',
    ),
    /fnn_migration_test database/,
  );
});
