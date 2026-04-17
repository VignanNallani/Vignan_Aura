// test-login-debug.js
// Debug the login process step by step

import { Pool } from 'pg';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
dotenv.config();

console.log('🔍 Login Debug Script\n');

const pool = new Pool({
  host: 'localhost',
  port: 5434,
  database: 'aura_db',
  user: 'postgres',
  password: 'postgres',
  ssl: false,
});

async function testLogin() {
  try {
    console.log('🔌 Connecting to database...');
    const client = await pool.connect();
    
    // Step 1: Find user by email
    console.log('\n📧 Step 1: Finding user by email...');
    const result = await client.query('SELECT * FROM users WHERE email = $1', ['admin@aura.com']);
    
    if (result.rows.length === 0) {
      console.log('❌ User not found');
      return;
    }
    
    console.log('✅ User found:');
    console.log('   ID:', result.rows[0].id);
    console.log('   Email:', result.rows[0].email);
    console.log('   Name:', result.rows[0].name);
    console.log('   Password hash length:', result.rows[0].password_hash.length);
    
    // Step 2: Test password comparison
    console.log('\n🔐 Step 2: Testing password comparison...');
    const user = result.rows[0];
    const testPassword = 'admin123';
    
    console.log('   Testing password:', testPassword);
    console.log('   Stored hash:', user.password_hash.substring(0, 20) + '...');
    
    const isValid = await bcrypt.compare(testPassword, user.password_hash);
    console.log('   Password valid:', isValid);
    
    if (isValid) {
      // Step 3: Test JWT token generation
      console.log('\n🎫 Step 3: Testing JWT token generation...');
      const jwt = await import('jsonwebtoken');
      const JWT_SECRET = process.env.JWT_SECRET;
      
      if (!JWT_SECRET) {
        console.log('❌ JWT_SECRET not found in environment');
      } else {
        console.log('✅ JWT_SECRET found');
        
        const token = jwt.sign(
          { id: user.id, email: user.email, name: user.name }, 
          JWT_SECRET, 
          { expiresIn: '30d' }
        );
        
        console.log('✅ Token generated successfully');
        console.log('   Token length:', token.length);
        console.log('   Token preview:', token.substring(0, 50) + '...');
      }
    }
    
    // Step 4: Check server logs for any errors
    console.log('\n📋 Step 4: Checking recent server activity...');
    console.log('   (Check server console for any error messages)');
    
    client.release();
    await pool.end();
    
    console.log('\n🎯 Debug Summary:');
    console.log('=================');
    console.log('✅ Database connection: Working');
    console.log('✅ User lookup: Working');
    console.log('✅ Password validation: ' + (isValid ? 'Working' : 'FAILED'));
    
    if (!isValid) {
      console.log('\n❌ ISSUE IDENTIFIED: Password comparison failed');
      console.log('🔧 SOLUTION: Create new user with fresh password');
    }
    
  } catch (error) {
    console.error('❌ Debug error:');
    console.error(`   ${error.message}`);
    await pool.end();
  }
}

testLogin();
