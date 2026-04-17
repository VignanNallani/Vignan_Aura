-- Use 1536 dimensions for embeddings (compatible with ivfflat)
-- This is sufficient for semantic search and under pgvector's index limit
ALTER TABLE memories ALTER COLUMN embedding TYPE vector(1536);

-- Create index for embeddings
DROP INDEX IF EXISTS memories_embedding_idx CASCADE;
CREATE INDEX memories_embedding_idx ON memories 
  USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Create user_settings table with proper foreign key type (integer)
DROP TABLE IF EXISTS user_settings CASCADE;
CREATE TABLE user_settings (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  voice_id TEXT DEFAULT 'default',
  proactive_recall BOOLEAN DEFAULT true,
  voice_autoplay BOOLEAN DEFAULT false,
  importance_threshold INTEGER DEFAULT 2,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ensure memories has all needed columns
ALTER TABLE memories ADD COLUMN IF NOT EXISTS sentiment TEXT DEFAULT 'neutral';
ALTER TABLE memories ADD COLUMN IF NOT EXISTS importance INTEGER DEFAULT 3;
