// Test AURA Memory System
import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:3001';

async function testMemorySystem() {
  console.log('🧠 Testing AURA Memory System\n');
  
  try {
    // Test 1: Save a memory
    console.log('1. Saving memory...');
    const memoryResponse = await fetch(`${BASE_URL}/memory`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: 'I decided the AURA launch date is March 15th and the budget is 50000 rupees'
      })
    });
    
    const memoryResult = await memoryResponse.json();
    console.log('✅ Memory saved:', memoryResult);
    
    // Wait 10 seconds
    console.log('\n2. Waiting 10 seconds...');
    await new Promise(resolve => setTimeout(resolve, 10000));
    
    // Test 2: Send related message to trigger proactive recall
    console.log('\n3. Sending related message...');
    const chatResponse = await fetch(`${BASE_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'What should I prepare for the launch?',
        sessionId: 'test-123'
      })
    });
    
    const chatResult = await chatResponse.json();
    console.log('✅ Chat response:');
    console.log('   Reply:', chatResult.reply);
    console.log('   Proactively recalled:', chatResult.proactivelyRecalled);
    console.log('   Recalled memories count:', chatResult.recalledMemories?.length || 0);
    
    if (chatResult.recalledMemories && chatResult.recalledMemories.length > 0) {
      console.log('   Recalled memories:');
      chatResult.recalledMemories.forEach((memory, index) => {
        console.log(`     ${index + 1}. Similarity: ${memory.similarity}% - "${memory.content}"`);
      });
    }
    
    // Test 3: Search memories
    console.log('\n4. Testing memory search...');
    const searchResponse = await fetch(`${BASE_URL}/memory/search?q=launch%20budget`);
    const searchResult = await searchResponse.json();
    console.log('✅ Search results:', searchResult);
    
    console.log('\n🎉 All tests completed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testMemorySystem();
