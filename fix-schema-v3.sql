-- Fix memories embedding dimension to 3072 (NVIDIA's nv-embed-v1 output)
ALTER TABLE memories ALTER COLUMN embedding TYPE vector(3072);

-- Drop old index if exists and create new one
DROP INDEX IF EXISTS memories_embedding_idx;
CREATE INDEX memories_embedding_idx ON memories 
  USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Fix user_settings table - check user table schema first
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

-- Ensure memories has all needed columns
ALTER TABLE memories ADD COLUMN IF NOT EXISTS sentiment TEXT DEFAULT 'neutral';
ALTER TABLE memories ADD COLUMN IF NOT EXISTS importance INTEGER DEFAULT 3;
