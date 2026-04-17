// test-db-connection.js
// Simple test to verify database connection and show current DATABASE_URL

import dotenv from 'dotenv';
dotenv.config();

console.log('🔍 Database Connection Test\n');

// Show DATABASE_URL (with password hidden)
const dbUrl = process.env.DATABASE_URL;
if (dbUrl) {
  const hiddenUrl = dbUrl.includes(':') ? dbUrl.replace(/(:([^@]+)@)/, ':***@') : dbUrl;
  console.log('📋 DATABASE_URL found:');
  console.log(`   ${hiddenUrl}`);
  
  // Check format
  const expectedFormat = 'postgresql://username:password@host:port/database_name';
  console.log(`\n📋 Expected format: ${expectedFormat}`);
  
  // Check if it matches expected pattern
  const pgPatternWithPassword = /^postgresql:\/\/[^:]+:[^@]+@[^:]+:\d+\/[^\/]+$/;
  const pgPatternWithoutPassword = /^postgresql:\/\/[^@]+@[^:]+:\d+\/[^\/]+$/;
  if (pgPatternWithPassword.test(dbUrl) || pgPatternWithoutPassword.test(dbUrl)) {
    console.log('✅ DATABASE_URL format looks correct');
  } else {
    console.log('❌ DATABASE_URL format may be incorrect');
    console.log('   Expected: postgresql://username:password@host:port/database_name');
    console.log('   Or: postgresql://username@host:port/database_name (for trust auth)');
    console.log('   Common issues:');
    console.log('   - Missing port number');
    console.log('   - Missing database name');
    console.log('   - Wrong protocol (should be postgresql:// not postgres://)');
  }
} else {
  console.log('❌ DATABASE_URL not found in environment variables');
  console.log('   Please check your .env file');
}

// Test connection
console.log('\n🔌 Testing database connection...');

import { pool, testConnection } from './db/connection.js';

testConnection()
  .then(result => {
    console.log('✅ Database connection successful!');
    console.log(`   Server time: ${result.now}`);
    console.log('\n🚀 Ready to run migrations and reembed script');
  })
  .catch(error => {
    console.error('❌ Database connection failed:');
    console.error(`   Error: ${error.message}`);
    
    if (error.message.includes('SASL')) {
      console.log('\n🔧 SASL Authentication Error - Common Causes:');
      console.log('   1. Wrong password in DATABASE_URL');
      console.log('   2. Wrong username in DATABASE_URL');
      console.log('   3. Database doesn\'t exist');
      console.log('   4. PostgreSQL server not running');
      console.log('   5. Firewall blocking connection');
      
      console.log('\n🔧 Fix Steps:');
      console.log('   1. Verify PostgreSQL is running: pg_isready');
      console.log('   2. Test connection manually: psql "your_database_url"');
      console.log('   3. Check database exists: \\l in psql');
      console.log('   4. Update DATABASE_URL in .env file');
    }
    
    if (error.message.includes('ENOTFOUND') || error.message.includes('ECONNREFUSED')) {
      console.log('\n🔧 Connection Error - Common Causes:');
      console.log('   1. Wrong host (localhost vs 127.0.0.1)');
      console.log('   2. Wrong port (usually 5432 for PostgreSQL)');
      console.log('   3. PostgreSQL not running');
      console.log('   4. Network issues');
    }
  })
  .finally(() => {
    process.exit(0);
  });
