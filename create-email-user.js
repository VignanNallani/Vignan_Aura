// create-email-user.js
// Create user that works with email-based login

import { Pool } from 'pg';
import dotenv from 'dotenv';
dotenv.config();

console.log('👤 Create Email-Based User\n');

const pool = new Pool({
  host: 'localhost',
  port: 5434,
  database: 'aura_db',
  user: 'postgres',
  password: 'postgres',
  ssl: false,
});

async function createEmailUser() {
  try {
    console.log('🔌 Connecting to database...');
    const client = await pool.connect();
    
    // Check if user already exists
    const existingUser = await client.query(
      'SELECT id, email FROM users WHERE email = $1',
      ['admin@aura.com']
    );
    
    if (existingUser.rows.length > 0) {
      console.log('✅ User with email "admin@aura.com" already exists');
      console.log('   ID:', existingUser.rows[0].id);
      console.log('   Email:', existingUser.rows[0].email);
      
      console.log('\n🔑 Login Credentials:');
      console.log('   Email: admin@aura.com');
      console.log('   Password: admin123');
      console.log('\n🌐 You can now login at: http://localhost:3001');
    } else {
      console.log('👤 Creating new user with email "admin@aura.com"...');
      
      // Hash password
      const bcrypt = await import('bcrypt');
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash('admin123', saltRounds);
      
      // Insert user with email as primary identifier
      const result = await client.query(
        'INSERT INTO users (email, password_hash, name, username) VALUES ($1, $2, $3, $4) RETURNING id, email, name, username',
        ['admin@aura.com', hashedPassword, 'Admin User', 'admin']
      );
      
      console.log('✅ User created successfully!');
      console.log('   ID:', result.rows[0].id);
      console.log('   Email:', result.rows[0].email);
      console.log('   Name:', result.rows[0].name);
      console.log('   Username:', result.rows[0].username);
      
      console.log('\n🔑 Login Credentials:');
      console.log('   Email: admin@aura.com');
      console.log('   Password: admin123');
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

createEmailUser();
