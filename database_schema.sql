-- Run this in your PostgreSQL database first
-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Memories table with vector embedding column
CREATE TABLE IF NOT EXISTS memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  embedding vector(4096),
  tags JSONB DEFAULT '[]',
  entities JSONB DEFAULT '{}',
  sentiment TEXT DEFAULT 'neutral',
  importance INTEGER DEFAULT 3,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Note: pgvector indexes don't support 4096 dimensions
-- We'll use exact search which is still fast for moderate datasets

-- Index for user lookups
CREATE INDEX IF NOT EXISTS memories_user_id_idx ON memories(user_id);

-- Insert a demo user for testing
INSERT INTO users (email, password_hash, name) 
VALUES ('demo@aura.ai', 'demo_hash', 'Demo User')
ON CONFLICT (email) DO NOTHING;

-- Migration commands for existing databases
-- Run these if you're updating an existing database:
-- ALTER TABLE memories ADD COLUMN IF NOT EXISTS sentiment TEXT DEFAULT 'neutral';
-- ALTER TABLE memories ADD COLUMN IF NOT EXISTS importance INTEGER DEFAULT 3;
