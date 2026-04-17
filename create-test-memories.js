// Create test memories for verification
import { saveMemory } from './lib/memoryManager.js';

const testMemories = [
  "I have a big meeting with an investor called Arun next Thursday. We need to show the memory graph feature.",
  "What should I prepare for Thursday's investor meeting?",
  "The AURA launch is scheduled for March with a budget of 50000 rupees.",
  "Sarah from marketing wants a demo next Friday - this is urgent!",
  "The tech stack uses Node.js, Express, PostgreSQL with pgvector for embeddings."
];

async function createTestMemories() {
  console.log('🎯 Creating test memories for verification...');
  
  try {
    for (const content of testMemories) {
      await saveMemory('demo-user', content);
      console.log(`✅ Saved: ${content.substring(0, 50)}...`);
    }
    console.log('\n🎉 Test memories created successfully!');
    console.log('Now running verification tests again...');
    
    // Run verification again
    const { execSync } = require('child_process');
    execSync('node week2-verification.js', { stdio: 'inherit' });
    
  } catch (error) {
    console.error('❌ Failed to create test memories:', error);
  }
}

createTestMemories();
