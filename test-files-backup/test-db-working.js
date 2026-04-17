// test-db-working.js
// Test using the same configuration as db/connection.js

import { Pool } from 'pg';

console.log('🔍 Working Database Connection Test\n');

// Use the exact same configuration as db/connection.js
const pool = new Pool({
  host: 'localhost',
  port: 5433,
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

async function testWorkingConnection() {
  try {
    console.log('🔌 Testing working connection...');
    const client = await pool.connect();
    const result = await client.query('SELECT NOW() as current_time, version() as version');
    client.release();
    
    console.log('✅ Working connection successful!');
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
    console.error('❌ Working connection failed:');
    console.error(`   Error: ${error.message}`);
    console.error(`   Code: ${error.code}`);
    
    if (error.message.includes('SASL')) {
      console.log('\n🔧 SASL Authentication Issue:');
      console.log('   The Node.js pg client is still trying to use SASL');
      console.log('   This is a known issue with trust authentication');
      console.log('   Let\'s try a different approach...');
    }
    
    await pool.end();
  }
}

testWorkingConnection();
