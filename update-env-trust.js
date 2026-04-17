// update-env-trust.js
// Script to update .env file for trust authentication (no password)

import fs from 'fs';

console.log('🔧 Updating .env file for trust authentication...\n');

const envPath = '.env';
if (!fs.existsSync(envPath)) {
  console.log('❌ .env file not found');
  process.exit(1);
}

let envContent = fs.readFileSync(envPath, 'utf8');
const lines = envContent.split('\n');

for (let i = 0; i < lines.length; i++) {
  if (lines[i].startsWith('DATABASE_URL=')) {
    lines[i] = 'DATABASE_URL=postgresql://postgres@localhost:5433/aura_db';
    break;
  }
}

fs.writeFileSync(envPath, lines.join('\n'));

console.log('✅ DATABASE_URL updated to: postgresql://postgres@localhost:5433/aura_db');
console.log('📁 .env file updated successfully');
