// test-db-final.js
// Final test with explicit configuration

import dotenv from 'dotenv';
dotenv.config();

console.log('🔍 Final Database Connection Test\n');

// Explicit configuration for trust authentication
const poolConfig = {
  host: 'localhost',
  port: 5433,
  database: 'aura_db',
  user: 'postgres',
  password: '', // Empty password for trust authentication
  ssl: false,
  max: 10,
  idleTimeoutMillis: 30000,
  client_encoding: 'UTF8',
  application_name: 'aura_app',
};

console.log('📋 Connection Configuration:');
console.log('  Host: localhost');
console.log('  Port: 5433');
console.log('  Database: aura_db');
console.log('  User: postgres');
console.log('  Password: (empty for trust)');
console.log('  SSL: false');

import { Pool } from 'pg';

const pool = new Pool(poolConfig);

async function testFinalConnection() {
  try {
    console.log('\n🔌 Testing final connection...');
    const client = await pool.connect();
    const result = await client.query('SELECT NOW() as current_time, version() as version');
    client.release();
    
    console.log('✅ Final connection successful!');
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
    console.log('\n🚀 Database is ready for AURA NVIDIA migration!');
    console.log('Next steps:');
    console.log('1. npm run reembed');
    console.log('2. npm start');
    
  } catch (error) {
    console.error('❌ Final connection failed:');
    console.error(`   Error: ${error.message}`);
    
    if (error.message.includes('ECONNREFUSED')) {
      console.log('\n🔧 Connection Refused:');
      console.log('   1. Check if Docker container is running');
      console.log('   2. Check port mapping (5433:5432)');
      console.log('   3. Check firewall settings');
    } else if (error.message.includes('authentication')) {
      console.log('\n🔧 Authentication Error:');
      console.log('   1. Check pg_hba.conf configuration');
      console.log('   2. Try restarting PostgreSQL container');
      console.log('   3. Check if trust authentication is enabled');
    }
    
    await pool.end();
  }
}

testFinalConnection();
