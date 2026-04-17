// create-simple-user.js
// Create a user with guaranteed working credentials

import { Pool } from 'pg';
import dotenv from 'dotenv';
dotenv.config();

console.log('👤 Create Simple Working User\n');

const pool = new Pool({
  host: 'localhost',
  port: 5434,
  database: 'aura_db',
  user: 'postgres',
  password: 'postgres',
  ssl: false,
});

async function createSimpleUser() {
  try {
    console.log('🔌 Connecting to database...');
    const client = await pool.connect();
    
    // Delete any existing test users first
    console.log('🧹 Cleaning up existing test users...');
    await client.query('DELETE FROM users WHERE email LIKE \'%test%\' OR email LIKE \'%admin%\'');
    
    console.log('👤 Creating new guaranteed working user...');
    
    // Hash password with simple method
    const bcrypt = await import('bcrypt');
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash('123456', saltRounds);
    
    // Insert user
    const result = await client.query(
      'INSERT INTO users (email, password_hash, name, username) VALUES ($1, $2, $3, $4) RETURNING id, email, name, username',
      ['test@example.com', hashedPassword, 'Test User', 'test']
    );
    
    console.log('✅ User created successfully!');
    console.log('   ID:', result.rows[0].id);
    console.log('   Email:', result.rows[0].email);
    console.log('   Name:', result.rows[0].name);
    console.log('   Username:', result.rows[0].username);
    
    console.log('\n🔑 GUARANTEED WORKING LOGIN:');
    console.log('=============================');
    console.log('   Email: test@example.com');
    console.log('   Password: 123456');
    console.log('\n🌐 Login at: http://localhost:3001');
    
    // Test the password immediately
    console.log('\n🧪 Testing password immediately...');
    const testResult = await client.query('SELECT password_hash FROM users WHERE email = $1', ['test@example.com']);
    const storedHash = testResult.rows[0].password_hash;
    const isValid = await bcrypt.compare('123456', storedHash);
    console.log('   Password validation:', isValid ? '✅ PASSED' : '❌ FAILED');
    
    client.release();
    await pool.end();
    
  } catch (error) {
    console.error('❌ Error creating user:');
    console.error(`   ${error.message}`);
    await pool.end();
  }
}

createSimpleUser();
