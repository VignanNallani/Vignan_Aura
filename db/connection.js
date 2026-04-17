import pg from 'pg';
const { Pool } = pg;

// Use explicit connection configuration with password
export const pool = new Pool({
  host: 'localhost',
  port: 5434,
  database: 'aura_db',
  user: 'postgres',
  password: 'postgres', // Use password authentication
  ssl: false,
  max: 10,
  idleTimeoutMillis: 30000,
  client_encoding: 'UTF8',
  application_name: 'aura_app',
  connectionTimeoutMillis: 10000,
});

export async function testConnection() {
  const client = await pool.connect();
  const result = await client.query('SELECT NOW()');
  client.release();
  return result.rows[0];
}
