// test-db-string.js
// Test using connection string directly

import { Pool } from 'pg';

console.log('🔍 Connection String Database Test\n');

// Test with connection string
const pool = new Pool({
  connectionString: 'postgresql://postgres:postgres@localhost:5434/aura_db',
  ssl: false,
});

async function testStringConnection() {
  try {
    console.log('🔌 Testing connection string...');
    const client = await pool.connect();
    const result = await client.query('SELECT NOW() as current_time, version() as version');
    client.release();
    
    console.log('✅ Connection string successful!');
    console.log(`   Server time: ${result.rows[0].current_time}`);
    console.log(`   PostgreSQL version: ${result.rows[0].version.split(' ')[1]}`);
    
    // Test if tables exist
    const tablesResult = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    
    console.log('\n📋 Tables found:');
    tablesResult.rows.forEach(row => {
      console.log(`   - ${row.table_name}`);
    });
    
    // Test if pgvector extension exists
    const vectorResult = await pool.query(`
      SELECT extname FROM pg_extension WHERE extname = 'vector'
    `);
    
    if (vectorResult.rows.length > 0) {
      console.log('✅ pgvector extension is installed');
    } else {
      console.log('❌ pgvector extension is NOT installed');
    }
    
    // Test if memories table has embedding column
    const memoryTableResult = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'memories' AND column_name = 'embedding'
    `);
    
    if (memoryTableResult.rows.length > 0) {
      console.log('✅ memories table has embedding column');
      console.log(`   Data type: ${memoryTableResult.rows[0].data_type}`);
    } else {
      console.log('❌ memories table missing embedding column');
    }
    
    await pool.end();
    console.log('\n🚀 DATABASE CONNECTION SUCCESSFUL!');
    console.log('✅ Ready to run npm run reembed');
    console.log('✅ Ready to start AURA with NVIDIA models');
    
  } catch (error) {
    console.error('❌ Connection string failed:');
    console.error(`   Error: ${error.message}`);
    console.error(`   Code: ${error.code}`);
    
    await pool.end();
  }
}

testStringConnection();
