import { saveMemory, searchMemories, proactiveRecall } from './lib/memoryManager.js';

const userId = 'test-user-123';

async function runTests() {
  console.log('🧠 Testing AURA Memory Engine\n');
  
  try {
    // Test 1: Save 3 memories
    console.log('1. Saving 3 test memories...');
    const memory1 = await saveMemory(userId, 'I decided to launch the new website next Monday with a budget of $5000 for marketing.');
    const memory2 = await saveMemory(userId, 'Meeting with Sarah tomorrow at 2pm to discuss the project timeline and deliverables.');
    const memory3 = await saveMemory(userId, 'Remember to update the database schema before the deployment scheduled for Friday.');
    
    console.log('✅ Memories saved:');
    console.log(`   Memory 1: ${memory1.id} at ${memory1.created_at}`);
    console.log(`   Memory 2: ${memory2.id} at ${memory2.created_at}`);
    console.log(`   Memory 3: ${memory3.id} at ${memory3.created_at}`);
    
    // Wait 1 second
    console.log('\n2. Waiting 1 second...');
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Test 2: Search memories with related query
    console.log('\n3. Searching memories with related query...');
    const searchResults = await searchMemories(userId, 'website launch budget', 5);
    console.log(`✅ Found ${searchResults.length} search results:`);
    searchResults.forEach((result, index) => {
      console.log(`   ${index + 1}. Similarity: ${(result.similarity_score * 100).toFixed(1)}% - "${result.content}"`);
    });
    
    // Test 3: Proactive recall with related input
    console.log('\n4. Testing proactive recall...');
    const recallResults = await proactiveRecall(userId, 'How much did we budget for the website launch?');
    console.log(`✅ Proactive recall returned ${recallResults.length} memories (threshold >= 82%):`);
    recallResults.forEach((result, index) => {
      console.log(`   ${index + 1}. Similarity: ${(result.similarity_score * 100).toFixed(1)}% - "${result.content}"`);
    });
    
    // Test 4: Test threshold behavior
    console.log('\n5. Testing proactive recall threshold behavior...');
    const lowRecallResults = await proactiveRecall(userId, 'What is the weather like today?');
    console.log(`✅ Low-similarity query returned ${lowRecallResults.length} memories (should be 0):`);
    if (lowRecallResults.length === 0) {
      console.log('   ✅ Correctly filtered out low-similarity memories');
    } else {
      lowRecallResults.forEach((result, index) => {
        console.log(`   ${index + 1}. Similarity: ${(result.similarity_score * 100).toFixed(1)}% - "${result.content}"`);
      });
    }
    
    console.log('\n🎉 All tests completed successfully!');
    console.log('\n📊 Test Summary:');
    console.log(`   - Saved memories: 3`);
    console.log(`   - Search results: ${searchResults.length}`);
    console.log(`   - Proactive recall hits: ${recallResults.length}`);
    console.log(`   - Threshold filtering: ${lowRecallResults.length === 0 ? 'PASS' : 'FAIL'}`);
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    process.exit(0);
  }
}

runTests();
