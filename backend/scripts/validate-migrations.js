const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { Client } = require('pg');
const { validateMigrationTestTarget } = require('../src/config/migrationTestTarget');

const databaseUrl = process.env.MIGRATION_TEST_DATABASE_URL;
if (!databaseUrl) {
  throw new Error('MIGRATION_TEST_DATABASE_URL must point to a disposable migration-test database.');
}

validateMigrationTestTarget(databaseUrl);

const repositoryRoot = path.resolve(__dirname, '../..');
const schemaSql = fs.readFileSync(
  path.join(repositoryRoot, '_PostgreSQL', 'free-news-network.sql'),
  'utf8',
);
const preflightSql = fs.readFileSync(
  path.join(repositoryRoot, '_PostgreSQL', 'migrations', '001_expand_favorites_for_articles.preflight.sql'),
  'utf8',
);
const migrationSql = fs.readFileSync(
  path.join(repositoryRoot, '_PostgreSQL', 'migrations', '001_expand_favorites_for_articles.sql'),
  'utf8',
);
const loginLockoutMigrationSql = fs.readFileSync(
  path.join(repositoryRoot, '_PostgreSQL', 'migrations', '002_login_attempt_lockout.sql'),
  'utf8',
);
const schemaName = `migration_test_${randomUUID().replace(/-/g, '')}`;
const client = new Client({ connectionString: databaseUrl });

async function validateMigration() {
  await client.connect();
  try {
    await client.query('BEGIN');
    await client.query(`CREATE SCHEMA "${schemaName}"`);
    await client.query(`SET LOCAL search_path TO "${schemaName}"`);
    await client.query(schemaSql);
    await client.query('DROP TABLE login_attempts');
    await client.query(preflightSql);
    await client.query(migrationSql);
    await client.query(loginLockoutMigrationSql);
    await client.query(loginLockoutMigrationSql);
    await client.query(preflightSql);
    await client.query(migrationSql);

    const columns = await client.query(
      `SELECT table_name, column_name, character_maximum_length
       FROM information_schema.columns
       WHERE table_schema = current_schema()
         AND (table_name, column_name) IN (
           ('favorites', 'name_type'),
           ('favorites', 'author'),
           ('favorites', 'publhished'),
           ('favorites_content', 'title'),
           ('favorites_content', 'description'),
           ('favorites_content', 'content_post'),
           ('favorites_url', 'url'),
           ('favorites_url', 'url_to_image'),
           ('favorites_content', 'content_is_excerpt')
         )`,
    );
    const columnMap = new Map(
      columns.rows.map((row) => [`${row.table_name}.${row.column_name}`, row.character_maximum_length]),
    );
    assert.equal(columnMap.get('favorites.name_type'), 200);
    assert.equal(columnMap.get('favorites.author'), 255);
    assert.equal(columnMap.get('favorites.publhished'), 100);
    assert.equal(columnMap.get('favorites_content.title'), 1000);
    assert.equal(columnMap.get('favorites_content.description'), 10000);
    assert.equal(columnMap.get('favorites_content.content_post'), 12000);
    assert.equal(columnMap.get('favorites_url.url'), null);
    assert.equal(columnMap.get('favorites_url.url_to_image'), null);
    assert.equal(columnMap.get('favorites_content.content_is_excerpt'), null);

    const indexes = await client.query(
      `SELECT indexname
       FROM pg_indexes
       WHERE schemaname = current_schema()`,
    );
    const indexNames = new Set(indexes.rows.map((row) => row.indexname));
    assert.ok(indexNames.has('favorites_user_id_favorites_id_idx'));
    assert.ok(indexNames.has('favorites_url_url_idx'));
    assert.ok(!indexNames.has('favorites_user_id_idx'));

    const loginAttempts = await client.query(
      `SELECT column_name, data_type, character_maximum_length, is_nullable
       FROM information_schema.columns
       WHERE table_schema = current_schema()
         AND table_name = 'login_attempts'`,
    );
    const attemptColumns = new Map(
      loginAttempts.rows.map((row) => [row.column_name, row]),
    );
    assert.equal(attemptColumns.get('email_hash').character_maximum_length, 64);
    assert.equal(attemptColumns.get('failed_attempts').data_type, 'smallint');
    assert.equal(attemptColumns.get('locked_until').data_type, 'timestamp with time zone');
    assert.equal(attemptColumns.get('updated_at').is_nullable, 'NO');
    assert.ok(indexNames.has('login_attempts_pkey'));
    assert.ok(indexNames.has('login_attempts_updated_at_idx'));

    await client.query('ROLLBACK');
    const schemaCheck = await client.query(
      'SELECT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = $1) AS schema_exists',
      [schemaName],
    );
    assert.equal(schemaCheck.rows[0].schema_exists, false);
    console.log('Migration preflight, repeat application, schema assertions, and rollback passed.');
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      console.error('Migration validation rollback failed:', rollbackError.message);
    }
    throw error;
  } finally {
    await client.end();
  }
}

validateMigration().catch((error) => {
  console.error('Migration validation failed:', error.message);
  process.exitCode = 1;
});
