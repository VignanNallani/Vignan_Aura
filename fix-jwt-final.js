// fix-jwt-final.js
// Fix JWT import and generate working secret

import dotenv from 'dotenv';
dotenv.config();
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import fs from 'fs';

console.log('🔧 Final JWT Fix\n');

// Generate a proper JWT_SECRET
const newSecret = crypto.randomBytes(64).toString('hex');

console.log('🔑 Generated new JWT_SECRET:');
console.log(newSecret.substring(0, 50) + '...');
console.log('Length:', newSecret.length);

// Update .env file
const envPath = '.env';
let envContent = fs.readFileSync(envPath, 'utf8');
const lines = envContent.split('\n');

// Remove existing JWT_SECRET line
const filteredLines = lines.filter(line => !line.startsWith('JWT_SECRET='));

// Add new JWT_SECRET
filteredLines.push(`JWT_SECRET=${newSecret}`);

fs.writeFileSync(envPath, filteredLines.join('\n'));

console.log('\n✅ JWT_SECRET updated in .env file');

// Test JWT generation
try {
  const testToken = jwt.sign({ test: 'value' }, newSecret);
  console.log('✅ JWT generation test: PASSED');
  console.log('Test token:', testToken.substring(0, 50) + '...');
} catch (error) {
  console.log('❌ JWT generation test: FAILED');
  console.log('Error:', error.message);
}

console.log('\n🔄 Please restart server: npm start');
console.log('Then try login with:');
console.log('Email: test@example.com');
console.log('Password: 123456');
