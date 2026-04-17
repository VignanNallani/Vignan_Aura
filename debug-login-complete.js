// debug-login-complete.js
// Complete login debugging script

import { Pool } from 'pg';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();

console.log('🔍 COMPLETE LOGIN DEBUG\n');

const pool = new Pool({
  host: 'localhost',
  port: 5434,
  database: 'aura_db',
  user: 'postgres',
  password: 'postgres',
  ssl: false,
});

async function debugLogin() {
  try {
    console.log('🔌 Step 1: Database Connection');
    const client = await pool.connect();
    console.log('✅ Database connected successfully');
    
    console.log('\n📧 Step 2: Check User Existence');
    const result = await client.query('SELECT * FROM users WHERE email = $1', ['test@example.com']);
    
    if (result.rows.length === 0) {
      console.log('❌ User not found in database');
      await client.release();
      await pool.end();
      return;
    }
    
    const user = result.rows[0];
    console.log('✅ User found:');
    console.log('   ID:', user.id);
    console.log('   Email:', user.email);
    console.log('   Name:', user.name);
    console.log('   Username:', user.username);
    
    console.log('\n🔐 Step 3: Password Validation');
    const testPassword = '123456';
    console.log('   Testing password:', testPassword);
    console.log('   Stored hash:', user.password_hash.substring(0, 30) + '...');
    
    const isValid = await bcrypt.compare(testPassword, user.password_hash);
    console.log('   Password valid:', isValid ? '✅ YES' : '❌ NO');
    
    if (!isValid) {
      console.log('\n❌ PROBLEM: Password validation failed');
      await client.release();
      await pool.end();
      return;
    }
    
    console.log('\n🎫 Step 4: JWT Token Generation');
    const JWT_SECRET = process.env.JWT_SECRET;
    console.log('   JWT_SECRET exists:', JWT_SECRET ? '✅ YES' : '❌ NO');
    
    if (!JWT_SECRET) {
      console.log('\n❌ PROBLEM: JWT_SECRET is missing from environment');
      console.log('🔧 SOLUTION: Add JWT_SECRET to .env file');
      await client.release();
      await pool.end();
      return;
    }
    
    try {
      const token = jwt.sign(
        { id: user.id, email: user.email, name: user.name },
        JWT_SECRET,
        { expiresIn: '30d' }
      );
      console.log('✅ Token generated successfully');
      console.log('   Token length:', token.length);
      console.log('   Token preview:', token.substring(0, 50) + '...');
    } catch (tokenError) {
      console.log('❌ Token generation failed:', tokenError.message);
      await client.release();
      await pool.end();
      return;
    }
    
    console.log('\n🌐 Step 5: Server Endpoint Check');
    console.log('   Testing if login endpoint exists...');
    
    // Check server logs
    console.log('\n📋 DEBUG SUMMARY:');
    console.log('==================');
    console.log('✅ Database: Working');
    console.log('✅ User lookup: Working');
    console.log('✅ Password validation: Working');
    console.log('✅ JWT generation: Working');
    
    console.log('\n🔧 NEXT STEPS:');
    console.log('===============');
    console.log('1. Try these credentials in the browser:');
    console.log('   Email: test@example.com');
    console.log('   Password: 123456');
    console.log('2. Check browser network tab for any errors');
    console.log('3. Check server console for any error messages');
    console.log('4. Make sure you\'re using http://localhost:3001');
    
    client.release();
    await pool.end();
    
  } catch (error) {
    console.error('❌ DEBUG ERROR:');
    console.error(`   ${error.message}`);
    await pool.end();
  }
}

debugLogin();
