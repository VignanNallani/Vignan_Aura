-- docker/init-db.sql
-- Database initialization script for AURA
-- This runs automatically when the container starts

-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Create memories table with all required columns including pgvector
CREATE TABLE IF NOT EXISTS memories (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  embedding vector(4096),  -- NVIDIA nv-embed-v1 outputs 4096 dimensions
  tags JSONB DEFAULT '[]',
  entities JSONB DEFAULT '{}',
  sentiment VARCHAR(20) DEFAULT 'neutral',
  importance INTEGER DEFAULT 3,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for optimal performance
CREATE INDEX IF NOT EXISTS memories_user_id_idx ON memories(user_id);
CREATE INDEX IF NOT EXISTS memories_created_at_idx ON memories(created_at DESC);
-- Vector index will be created manually after migration to handle 4096 dimensions

-- Create tags index for JSONB
CREATE INDEX IF NOT EXISTS memories_tags_idx ON memories USING GIN(tags);

-- Create entities index for JSONB
CREATE INDEX IF NOT EXISTS memories_entities_idx ON memories USING GIN(entities);

-- Add comments for documentation
COMMENT ON TABLE memories IS 'AURA memory storage with pgvector embeddings';
COMMENT ON COLUMN memories.embedding IS '4096-dimensional embedding vector using NVIDIA nv-embed-v1';
COMMENT ON COLUMN memories.tags IS 'Array of tags extracted from content';
COMMENT ON COLUMN memories.entities IS 'Structured entities (people, projects, dates, etc.)';
COMMENT ON COLUMN memories.sentiment IS 'Sentiment analysis: positive|neutral|negative|urgent';
COMMENT ON COLUMN memories.importance IS 'Importance rating: 1-5 (5=critical)';

-- Create users table for authentication
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(255) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS users_username_idx ON users(username);
CREATE INDEX IF NOT EXISTS users_email_idx ON users(email);

COMMENT ON TABLE users IS 'AURA user authentication';

-- Create sessions table for Redis fallback (optional)
CREATE TABLE IF NOT EXISTS sessions (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  session_data JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions(user_id);
CREATE INDEX IF NOT EXISTS sessions_created_at_idx ON sessions(created_at DESC);

COMMENT ON TABLE sessions IS 'AURA session storage (fallback for Redis)';

-- Grant permissions to postgres user
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO postgres;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO postgres;

-- Set timezone for consistent timestamps
SET timezone = 'UTC';

-- Log successful initialization
DO $$
BEGIN
    RAISE NOTICE 'AURA database initialized successfully with pgvector extension';
    RAISE NOTICE 'Tables created: memories, users, sessions';
    RAISE NOTICE 'Indexes created for optimal performance';
END $$;
