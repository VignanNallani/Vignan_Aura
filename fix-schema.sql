-- Fix users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS username TEXT;
UPDATE users SET username = COALESCE(username, email) WHERE username IS NULL OR username = '';
ALTER TABLE users ALTER COLUMN username SET NOT NULL;

-- Fix memories embedding dimension
ALTER TABLE memories ALTER COLUMN embedding TYPE vector(4096);

-- Recreate index with new dimension
DROP INDEX IF EXISTS memories_embedding_idx;
CREATE INDEX memories_embedding_idx ON memories 
  USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Add missing columns for metadata
ALTER TABLE memories ADD COLUMN IF NOT EXISTS sentiment TEXT DEFAULT 'neutral';
ALTER TABLE memories ADD COLUMN IF NOT EXISTS importance INTEGER DEFAULT 3;

-- Create user_settings table if it doesn't exist
CREATE TABLE IF NOT EXISTS user_settings (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  voice_id TEXT DEFAULT 'default',
  proactive_recall BOOLEAN DEFAULT true,
  voice_autoplay BOOLEAN DEFAULT false,
  importance_threshold INTEGER DEFAULT 2,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
