// create-fixed-user.js
// Script to create a test user with fixed table structure

import { Pool } from 'pg';
import dotenv from 'dotenv';
dotenv.config();

console.log('👤 Create User Script (Fixed)\n');

const pool = new Pool({
  host: 'localhost',
  port: 5434,
  database: 'aura_db',
  user: 'postgres',
  password: 'postgres',
  ssl: false,
});

async function createUser() {
  try {
    console.log('🔌 Connecting to database...');
    const client = await pool.connect();
    
    // Check if user already exists
    const existingUser = await client.query(
      'SELECT id, username FROM users WHERE username = $1',
      ['auratest']
    );
    
    if (existingUser.rows.length > 0) {
      console.log('✅ User "auratest" already exists');
      console.log('   ID:', existingUser.rows[0].id);
      console.log('   Username:', existingUser.rows[0].username);
      
      console.log('\n🔑 Login Credentials:');
      console.log('   Username: auratest');
      console.log('   Password: aura123456');
      console.log('\n🌐 You can now login at: http://localhost:3001');
    } else {
      console.log('👤 Creating new user "auratest"...');
      
      // Hash password (simple for demo)
      const bcrypt = await import('bcrypt');
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash('aura123456', saltRounds);
      
      // Insert user (without name field since it was just added)
      const result = await client.query(
        'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username, email',
        ['auratest', 'aura@example.com', hashedPassword]
      );
      
      console.log('✅ User created successfully!');
      console.log('   ID:', result.rows[0].id);
      console.log('   Username:', result.rows[0].username);
      console.log('   Email:', result.rows[0].email);
      
      console.log('\n🔑 Login Credentials:');
      console.log('   Username: auratest');
      console.log('   Password: aura123456');
      console.log('\n🌐 You can now login at: http://localhost:3001');
    }
    
    client.release();
    await pool.end();
    
  } catch (error) {
    console.error('❌ Error creating user:');
    console.error(`   ${error.message}`);
    await pool.end();
  }
}

createUser();
