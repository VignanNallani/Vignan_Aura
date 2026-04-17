// debug-env.js
// Debug script to check actual environment variables

import dotenv from 'dotenv';
dotenv.config();

console.log('🔍 Environment Variables Debug\n');

console.log('DATABASE_URL:');
console.log(`"${process.env.DATABASE_URL}"`);
console.log(`Length: ${process.env.DATABASE_URL?.length || 0}`);

console.log('\nCharacter by character:');
const url = process.env.DATABASE_URL || '';
for (let i = 0; i < url.length; i++) {
  const char = url[i];
  const code = url.charCodeAt(i);
  console.log(`  [${i}] "${char}" (${code})`);
}

console.log('\nChecking for common issues:');
if (!url) {
  console.log('❌ DATABASE_URL is empty or undefined');
} else if (url.includes('undefined')) {
  console.log('❌ DATABASE_URL contains "undefined"');
} else if (url.includes('null')) {
  console.log('❌ DATABASE_URL contains "null"');
} else if (!url.includes('postgres:postgres')) {
  console.log('❌ DATABASE_URL doesn\'t contain expected credentials');
} else {
  console.log('✅ DATABASE_URL appears to be set correctly');
}

// Test if we can parse it
try {
  const urlObj = new URL(url);
  console.log('\n✅ Parsed URL:');
  console.log(`  Protocol: ${urlObj.protocol}`);
  console.log(`  Username: ${urlObj.username}`);
  console.log(`  Password: ${urlObj.password ? '***' : 'MISSING'}`);
  console.log(`  Hostname: ${urlObj.hostname}`);
  console.log(`  Port: ${urlObj.port}`);
  console.log(`  Pathname: ${urlObj.pathname}`);
} catch (error) {
  console.log('\n❌ Failed to parse URL:', error.message);
}
