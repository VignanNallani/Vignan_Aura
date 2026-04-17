// test-db-dummy.js
// Test with dummy password to bypass SASL requirement

import { Pool } from 'pg';

console.log('🔍 Dummy Password Database Connection Test\n');

// Try with dummy password to satisfy SASL requirement
const pool = new Pool({
  connectionString: 'postgresql://postgres:dummy@localhost:5433/aura_db',
  ssl: false,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
});

async function testDummyConnection() {
  try {
    console.log('🔌 Testing with dummy password...');
    const client = await pool.connect();
    const result = await client.query('SELECT NOW() as current_time');
    client.release();
    
    console.log('✅ Dummy password connection successful!');
    console.log(`   Server time: ${result.rows[0].current_time}`);
    
    await pool.end();
    console.log('\n🚀 Database connection works with dummy password!');
    
  } catch (error) {
    console.error('❌ Dummy password connection failed:');
    console.error(`   Error: ${error.message}`);
    console.error(`   Code: ${error.code}`);
    
    await pool.end();
  }
}

testDummyConnection();
