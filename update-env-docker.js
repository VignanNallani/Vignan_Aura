// update-env-docker.js
// Script to update .env file for Docker database

import fs from 'fs';
import path from 'path';

console.log('🔧 Updating .env file for Docker PostgreSQL...\n');

const envPath = '.env';
const envExamplePath = '.env.example';

// Read the current .env file or create from example
let envContent = '';
if (fs.existsSync(envPath)) {
  envContent = fs.readFileSync(envPath, 'utf8');
  console.log('📋 Found existing .env file');
} else if (fs.existsSync(envExamplePath)) {
  envContent = fs.readFileSync(envExamplePath, 'utf8');
  console.log('📋 Creating .env from .env.example');
} else {
  console.log('❌ Neither .env nor .env.example found');
  process.exit(1);
}

// Update the DATABASE_URL line
const lines = envContent.split('\n');
let updated = false;

for (let i = 0; i < lines.length; i++) {
  if (lines[i].startsWith('DATABASE_URL=')) {
    lines[i] = 'DATABASE_URL=postgresql://postgres:postgres@localhost:5432/aura_db';
    updated = true;
    break;
  }
}

if (!updated) {
  // Add DATABASE_URL if not found
  lines.push('DATABASE_URL=postgresql://postgres:postgres@localhost:5432/aura_db');
}

// Write the updated content
fs.writeFileSync(envPath, lines.join('\n'));

console.log('✅ DATABASE_URL updated to: postgresql://postgres:postgres@localhost:5432/aura_db');
console.log('📁 .env file updated successfully');

// Show the updated DATABASE_URL (hidden password)
console.log('\n🔍 Updated DATABASE_URL:');
console.log('   postgresql://postgres:***@localhost:5432/aura_db');

console.log('\n🚀 Ready for Docker database setup!');
console.log('Next steps:');
console.log('1. docker-compose up -d');
console.log('2. node test-db-connection.js');
console.log('3. npm run reembed');
console.log('4. npm start');
