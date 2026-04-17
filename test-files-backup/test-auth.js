// Test AURA Authentication System
import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:3001';

async function testAuth() {
  console.log('🔐 Testing AURA Authentication System\n');
  
  try {
    // Test 1: Register a user
    console.log('1. Registering user...');
    const registerResponse = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'test@aura.app',
        password: 'test123',
        name: 'Vikas'
      })
    });
    
    const registerResult = await registerResponse.json();
    console.log('✅ Registration response:', registerResult);
    
    let token = registerResult.token;
    
    if (!token) {
      // If registration fails (user exists), try login
      console.log('\n2. User might already exist, trying login...');
      const loginResponse = await fetch(`${BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'test@aura.app',
          password: 'test123'
        })
      });
      
      const loginResult = await loginResponse.json();
      console.log('✅ Login response:', loginResult);
      token = loginResult.token;
    }
    
    if (!token) {
      throw new Error('Failed to get authentication token');
    }
    
    console.log('\n3. Testing protected route WITHOUT token...');
    const noAuthResponse = await fetch(`${BASE_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Hello AURA',
        sessionId: 'test-session'
      })
    });
    
    console.log('✅ Response without token:', noAuthResponse.status, noAuthResponse.statusText);
    const noAuthResult = await noAuthResponse.json();
    console.log('   Body:', noAuthResult);
    
    console.log('\n4. Testing protected route WITH token...');
    const authResponse = await fetch(`${BASE_URL}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + token
      },
      body: JSON.stringify({
        message: 'I am building AURA to help people remember better',
        sessionId: 'test-session'
      })
    });
    
    console.log('✅ Response with token:', authResponse.status, authResponse.statusText);
    const authResult = await authResponse.json();
    console.log('   Reply:', authResult.reply);
    console.log('   Proactively recalled:', authResult.proactivelyRecalled);
    
    console.log('\n🎉 Authentication test completed!');
    console.log('\n📊 Summary:');
    console.log(`   - Registration: ${registerResponse.status === 200 ? 'SUCCESS' : 'FAILED'}`);
    console.log(`   - Auth required: ${noAuthResponse.status === 401 ? 'WORKING' : 'FAILED'}`);
    console.log(`   - Auth granted: ${authResponse.status === 200 ? 'WORKING' : 'FAILED'}`);
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testAuth();
