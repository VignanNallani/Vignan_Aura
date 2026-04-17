// AURA Memory Tuning Test
import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:3001';
const TEST_MEMORIES = [
  "I decided AURA launch is in March and budget is 50000 rupees",
  "Sarah from the marketing team wants a demo next Friday", 
  "The tech stack for AURA is Node.js Express PostgreSQL pgvector",
  "I need to buy a new laptop before investor meeting",
  "My co-founder Raj thinks we should target enterprise customers first"
];

const TEST_QUERIES = [
  "What should I prepare for launch?",
  "Who do I have a meeting with?",
  "What database are we using?",
  "What did Raj say about customers?",
  "How much money do we have?"
];

let authToken = null;

async function getAuthToken() {
  try {
    const response = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'test@week1.aura',
        password: 'test123'
      })
    });
    
    if (response.ok) {
      const data = await response.json();
      return data.token;
    }
  } catch (err) {
    console.log('⚠️  Auth failed, using mock token for testing');
  }
  
  return 'mock-token-for-testing';
}

async function saveMemory(content, token) {
  const response = await fetch(`${BASE_URL}/memory`, {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer ' + token,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ content })
  });
  
  if (response.ok) {
    const data = await response.json();
    console.log(`✅ Saved: "${content.substring(0, 50)}..." (ID: ${data.memoryId})`);
    return true;
  } else {
    const error = await response.text();
    console.log(`❌ Save failed: ${error}`);
    return false;
  }
}

async function testQuery(query, token) {
  const response = await fetch(`${BASE_URL}/memory/debug?q=${encodeURIComponent(query)}`, {
    headers: {
      'Authorization': 'Bearer ' + token
    }
  });
  
  if (response.ok) {
    const data = await response.json();
    console.log(`\n🔍 Query: "${query}"`);
    console.log(`   Threshold: ${data.threshold}`);
    
    if (data.results.length > 0) {
      data.results.forEach((result, i) => {
        const status = result.wouldRecall ? '✅ RECALL' : '❌ NO RECALL';
        console.log(`   ${i+1}. "${result.preview}" - ${result.similarity} - ${status}`);
      });
    } else {
      console.log('   No results found');
    }
    
    return data.results.some(r => r.wouldRecall);
  } else {
    console.log(`❌ Query failed: ${response.status}`);
    return false;
  }
}

async function runTuningTest() {
  console.log('🚀 AURA Memory Tuning Test\n');
  
  // Get auth token
  authToken = await getAuthToken();
  console.log(`Using token: ${authToken.substring(0, 20)}...\n`);
  
  // Save test memories
  console.log('💾 Saving test memories...');
  let savedCount = 0;
  for (const memory of TEST_MEMORIES) {
    const success = await saveMemory(memory, authToken);
    if (success) savedCount++;
    await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second between saves
  }
  console.log(`\n✅ Saved ${savedCount}/${TEST_MEMORIES.length} memories\n`);
  
  // Wait a bit for embeddings to process
  console.log('⏳ Waiting 3 seconds for embeddings to process...');
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  // Test queries
  console.log('🧪 Testing similarity scoring...\n');
  let recallCount = 0;
  for (const query of TEST_QUERIES) {
    const wouldRecall = await testQuery(query, authToken);
    if (wouldRecall) recallCount++;
    await new Promise(resolve => setTimeout(resolve, 500)); // Small delay between queries
  }
  
  console.log(`\n📊 Results Summary:`);
  console.log(`   Queries that would recall: ${recallCount}/${TEST_QUERIES.length}`);
  console.log(`   Recall rate: ${Math.round((recallCount / TEST_QUERIES.length) * 100)}%`);
  
  if (recallCount === TEST_QUERIES.length) {
    console.log(`\n🎉 Perfect! All queries would trigger recall.`);
    console.log(`✅ Threshold 0.78 is working correctly.`);
  } else if (recallCount >= 4) {
    console.log(`\n👍 Good! ${recallCount}/${TEST_QUERIES.length} queries trigger recall.`);
    console.log(`✅ Threshold 0.78 is acceptable.`);
  } else {
    console.log(`\n⚠️  Only ${recallCount}/${TEST_QUERIES.length} queries trigger recall.`);
    console.log(`🔧 Consider lowering threshold to 0.75 or 0.72 for better recall.`);
  }
  
  return { savedCount, recallCount, totalQueries: TEST_QUERIES.length };
}

runTuningTest().catch(console.error);
