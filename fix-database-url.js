// fix-database-url.js
// Script to help fix the DATABASE_URL configuration

import dotenv from 'dotenv';
import fs from 'fs';
dotenv.config();

console.log('🔧 Database URL Fix Helper\n');

console.log('📋 Current DATABASE_URL:');
const currentUrl = process.env.DATABASE_URL;
if (currentUrl) {
  const hiddenUrl = currentUrl.replace(/(:([^@]+)@)/, ':***@');
  console.log(`   ${hiddenUrl}`);
}

console.log('\n❌ PROBLEM IDENTIFIED:');
console.log('   Missing username and password in DATABASE_URL');

console.log('\n✅ SOLUTION:');
console.log('   The DATABASE_URL should include username and password');

console.log('\n📝 COMMON POSTGRESQL SETUPS:');

console.log('\n1️⃣ If using PostgreSQL with default setup:');
console.log('   Username: postgres');
console.log('   Password: [your_postgres_password]');
console.log('   Format: postgresql://postgres:your_password@localhost:5432/aura_db');

console.log('\n2️⃣ If using Docker PostgreSQL:');
console.log('   Username: postgres');
console.log('   Password: postgres (default for many Docker images)');
console.log('   Format: postgresql://postgres:postgres@localhost:5432/aura_db');

console.log('\n3️⃣ If using Railway or similar service:');
console.log('   Check your Railway dashboard for the connection string');
console.log('   Format will be provided by the service');

console.log('\n🔧 STEPS TO FIX:');

console.log('\nStep 1: Update your .env file');
console.log('   Replace the DATABASE_URL line with one of the formats above');
console.log('   Make sure to replace "your_password" with your actual PostgreSQL password');

console.log('\nStep 2: Test the connection');
console.log('   Run: node test-db-connection.js');

console.log('\nStep 3: If still failing, check:');
console.log('   - PostgreSQL is running on port 5432');
console.log('   - Database "aura_db" exists');
console.log('   - Username and password are correct');

console.log('\n🔍 HOW TO CHECK IF POSTGRESQL IS RUNNING:');

console.log('\nWindows (if PostgreSQL installed):');
console.log('   1. Open Services');
console.log('   2. Look for "postgresql-x64-16" or similar');
console.log('   3. Check if it\'s running');

console.log('\nDocker (if using Docker):');
console.log('   docker ps | grep postgres');

console.log('\n🗄️ HOW TO CREATE THE DATABASE (if needed):');
console.log('   1. Connect to PostgreSQL: psql -U postgres');
console.log('   2. Create database: CREATE DATABASE aura_db;');
console.log('   3. Exit: \\q');

console.log('\n📋 EXAMPLE .env FILE:');
console.log('   # Database Configuration');
console.log('   DATABASE_URL=postgresql://postgres:your_password@localhost:5432/aura_db');

console.log('\n⚠️ IMPORTANT:');
console.log('   - Replace "your_password" with your actual PostgreSQL password');
console.log('   - Keep the password secure and don\'t commit it to git');
console.log('   - The .env file should already be in .gitignore');

console.log('\n🚀 After fixing DATABASE_URL:');
console.log('   1. Run: node test-db-connection.js (to verify)');
console.log('   2. Run: npm run migrate:embeddings');
console.log('   3. Run: npm run reembed');
console.log('   4. Restart server: npm start');

// Check if .env file exists and show its location
try {
  const envPath = '.env';
  if (fs.existsSync(envPath)) {
    console.log(`\n📁 .env file location: ${envPath}`);
    console.log('   Edit this file to update your DATABASE_URL');
  } else {
    console.log('\n❌ .env file not found');
    console.log('   Create .env file based on .env.example');
  }
} catch (error) {
  console.log('\n❌ Could not check .env file');
}
