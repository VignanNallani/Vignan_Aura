// test-db-simple.js
// Simple test using node-postgres with specific auth options

import { Pool } from 'pg';

console.log('🔍 Simple Database Connection Test\n');

// Try with explicit auth method disable
const pool = new Pool({
  host: 'localhost',
  port: 5433,
  database: 'aura_db',
  user: 'postgres',
  password: '',
  ssl: false,
  // Try to force simple authentication
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
});

async function testSimpleConnection() {
  try {
    console.log('🔌 Testing simple connection...');
    const client = await pool.connect();
    const result = await client.query('SELECT NOW() as current_time');
    client.release();
    
    console.log('✅ Simple connection successful!');
    console.log(`   Server time: ${result.rows[0].current_time}`);
    
    await pool.end();
    console.log('\n🚀 Database connection works!');
    
  } catch (error) {
    console.error('❌ Simple connection failed:');
    console.error(`   Error: ${error.message}`);
    console.error(`   Code: ${error.code}`);
    
    await pool.end();
  }
}

testSimpleConnection();
