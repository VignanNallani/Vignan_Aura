// test-env-loading.js
// Test if .env is being loaded correctly

import dotenv from 'dotenv';
dotenv.config();

console.log('🔍 Environment Loading Test\n');

console.log('JWT_SECRET:', process.env.JWT_SECRET ? '✅ SET' : '❌ NOT SET');
console.log('DATABASE_URL:', process.env.DATABASE_URL ? '✅ SET' : '❌ NOT SET');
console.log('NVIDIA_API_KEY:', process.env.NVIDIA_API_KEY ? '✅ SET' : '❌ NOT SET');

if (process.env.JWT_SECRET) {
  console.log('JWT_SECRET length:', process.env.JWT_SECRET.length);
  console.log('JWT_SECRET preview:', process.env.JWT_SECRET.substring(0, 30) + '...');
}

// Test if we can import and use the auth module
try {
  const { loginUser } = await import('./lib/auth.js');
  console.log('\n✅ Auth module imported successfully');
  
  // Test login
  const result = await loginUser('test@example.com', '123456');
  console.log('✅ Login test successful');
  console.log('User ID:', result.user.id);
  console.log('User Email:', result.user.email);
  console.log('Token length:', result.token.length);
  
} catch (error) {
  console.log('\n❌ Auth module test failed:');
  console.log('Error:', error.message);
}
