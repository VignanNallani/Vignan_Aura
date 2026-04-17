-- db/migrate_embedding_dim.sql
-- Run this migration BEFORE switching embedding models
-- Migrates from OpenAI's 1536 dimensions to NVIDIA's 4096 dimensions

-- Step 1: Drop old index
DROP INDEX IF EXISTS memories_embedding_idx;

-- Step 2: Alter the embedding column to 4096 dimensions
ALTER TABLE memories 
  ALTER COLUMN embedding TYPE vector(4096);

-- Step 3: Clear existing embeddings — they're wrong dimension now
-- (you'll regenerate them with the backfill script below)
UPDATE memories SET embedding = NULL;

-- Step 4: Recreate the index for 4096 dimensions
CREATE INDEX memories_embedding_idx 
  ON memories USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

-- Step 5: Add a comment to track the migration
COMMENT ON COLUMN memories.embedding IS '4096-dimensional embedding vector using NVIDIA nv-embed-v1';
