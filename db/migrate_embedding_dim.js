// db/migrate_embedding_dim.js
// JavaScript migration script for embedding dimension change

import { pool } from '../db/connection.js';
import dotenv from 'dotenv';
dotenv.config();

async function migrateEmbeddingDimensions() {
  console.log('🔄 Starting embedding dimension migration...');
  
  try {
    // Step 1: Drop old index
    console.log('Dropping old embedding index...');
    await pool.query('DROP INDEX IF EXISTS memories_embedding_idx');
    
    // Step 2: Alter column to 4096 dimensions
    console.log('Altering embedding column to 4096 dimensions...');
    await pool.query('ALTER TABLE memories ALTER COLUMN embedding TYPE vector(4096)');
    
    // Step 3: Clear existing embeddings
    console.log('Clearing existing embeddings (wrong dimensions)...');
    await pool.query('UPDATE memories SET embedding = NULL');
    
    // Step 4: Recreate index for 4096 dimensions
    console.log('Creating new embedding index for 4096 dimensions...');
    await pool.query(`
      CREATE INDEX memories_embedding_idx 
      ON memories USING ivfflat (embedding vector_cosine_ops)
      WITH (lists = 100)
    `);
    
    // Step 5: Add comment
    console.log('Adding migration comment...');
    await pool.query(`
      COMMENT ON COLUMN memories.embedding IS '4096-dimensional embedding vector using NVIDIA nv-embed-v1'
    `);
    
    console.log('✅ Embedding dimension migration completed successfully!');
    console.log('Next step: Run npm run reembed to regenerate all embeddings with NVIDIA.');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
  
  await pool.end();
  process.exit(0);
}

migrateEmbeddingDimensions();
