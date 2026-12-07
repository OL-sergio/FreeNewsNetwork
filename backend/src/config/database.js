const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || undefined,
  host: process.env.DATABASE_URL ? undefined : process.env.PGHOST || 'localhost',
  port: process.env.DATABASE_URL ? undefined : Number(process.env.PGPORT || 5432),
  database: process.env.DATABASE_URL
    ? undefined
    : process.env.PGDATABASE || 'free-news-network',
  user: process.env.DATABASE_URL ? undefined : process.env.PGUSER || 'postgres',
  password: process.env.DATABASE_URL ? undefined : process.env.PGPASSWORD,
  ssl: process.env.PGSSLMODE === 'require' ? true : undefined,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (error) => {
  console.error('Unexpected PostgreSQL pool error:', error.message);
});

async function checkDatabase() {
  await pool.query('SELECT 1');
}

async function closeDatabase() {
  await pool.end();
}

module.exports = {
  checkDatabase,
  closeDatabase,
  pool,
};
