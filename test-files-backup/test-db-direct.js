// test-db-direct.js
// Test database connection with explicit parameters

import { Pool } from 'pg';

console.log('🔍 Direct Database Connection Test\n');

// Try with explicit connection parameters instead of connection string
const pool = new Pool({
  host: 'localhost',
  port: 5433,
  database: 'aura_db',
  user: 'postgres',
  // password: 'postgres', // Remove password for trust authentication
  ssl: false,
  client_encoding: 'UTF8',
  application_name: 'aura_app',
});

console.log('📋 Connection Parameters:');
console.log('  Host: localhost');
console.log('  Port: 5433');
console.log('  Database: aura_db');
console.log('  User: postgres');
console.log('  Password: ***');
console.log('  SSL: false');

async function testDirectConnection() {
  try {
    console.log('\n🔌 Testing direct connection...');
    const client = await pool.connect();
    const result = await client.query('SELECT NOW() as current_time, version() as version');
    client.release();
    
    console.log('✅ Direct connection successful!');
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
    
    await pool.end();
    console.log('\n🚀 Database is ready for AURA!');
    
  } catch (error) {
    console.error('❌ Direct connection failed:');
    console.error(`   Error: ${error.message}`);
    
    if (error.message.includes('ECONNREFUSED')) {
      console.log('\n🔧 Connection Refused:');
      console.log('   1. Check if Docker container is running');
      console.log('   2. Check port mapping (5433:5432)');
      console.log('   3. Check firewall settings');
    } else if (error.message.includes('authentication')) {
      console.log('\n🔧 Authentication Error:');
      console.log('   1. Check username and password');
      console.log('   2. Check database exists');
      console.log('   3. Check pg_hba.conf in container');
    }
    
    await pool.end();
  }
}

testDirectConnection();
