// test-login-endpoint.js
// Test the login endpoint directly

import fetch from 'node-fetch';

console.log('🌐 Testing Login Endpoint Directly\n');

async function testLoginEndpoint() {
  try {
    console.log('📧 Sending login request...');
    
    const response = await fetch('http://localhost:3001/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'test@example.com',
        password: '123456'
      })
    });
    
    console.log('📡 Response Status:', response.status);
    console.log('📡 Response Headers:', Object.fromEntries(response.headers.entries()));
    
    const responseText = await response.text();
    console.log('📡 Response Body:', responseText);
    
    if (response.ok) {
      console.log('\n✅ Login endpoint working!');
      const data = JSON.parse(responseText);
      console.log('   User ID:', data.user?.id);
      console.log('   User Email:', data.user?.email);
      console.log('   Token length:', data.token?.length);
    } else {
      console.log('\n❌ Login endpoint failed');
      console.log('   Status:', response.status);
      console.log('   Error:', responseText);
    }
    
  } catch (error) {
    console.error('❌ Network error:');
    console.error(`   ${error.message}`);
  }
}

testLoginEndpoint();
