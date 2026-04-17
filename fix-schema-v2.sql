-- Fix memories embedding dimension to 4096 (requires hnsw index)
ALTER TABLE memories ALTER COLUMN embedding TYPE vector(4096);

-- Use HNSW index which supports up to 2^20 dimensions
DROP INDEX IF EXISTS memories_embedding_idx;
CREATE INDEX memories_embedding_idx ON memories 
  USING hnsw (embedding vector_cosine_ops);

-- Verify user_settings foreign key type
DROP TABLE IF EXISTS user_settings CASCADE;
CREATE TABLE user_settings (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  voice_id TEXT DEFAULT 'default',
  proactive_recall BOOLEAN DEFAULT true,
  voice_autoplay BOOLEAN DEFAULT false,
  importance_threshold INTEGER DEFAULT 2,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
