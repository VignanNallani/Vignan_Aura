// lib/memoryManager.js — UPDATED
// Only change: generateEmbedding now uses NVIDIA nv-embed-v1

import { nvidiaClient, openaiClient, MODELS } from './aiProviders.js';
import { pool } from '../db/connection.js';

// ─── Embedding — now FREE via NVIDIA ─────────────────────────────────────────
export async function generateEmbedding(text) {
  const response = await nvidiaClient.embeddings.create({
    model: MODELS.embedding,
    input: text.slice(0, 8000),
    encoding_format: 'float'
  });
  return response.data[0].embedding; // 4096-dimensional vector
}

// ─── Entity extraction — now FREE via dracarys ───────────────────────────────
export async function extractEntities(content) {
  const response = await nvidiaClient.chat.completions.create({
    model: MODELS.tagging,
    max_tokens: 300,
    temperature: 0,
    messages: [{
      role: 'system',
      content: `Extract structured metadata. Return ONLY valid JSON, no explanation, no markdown.
Format: {
  "tags": ["tag1","tag2"],
  "entities": {
    "people": [], "projects": [], "decisions": [],
    "dates": [], "amounts": [], "action_items": []
  },
  "sentiment": "positive|neutral|negative|urgent",
  "importance": 3
}`
    }, {
      role: 'user',
      content: content
    }]
  });

  try {
    const raw = response.choices[0].message.content.trim();
    const cleaned = raw.replace(/```json|```/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    return { tags: [], entities: {}, sentiment: 'neutral', importance: 3 };
  }
}

// ─── Save memory — same as before, embedding is now NVIDIA ───────────────────
export async function saveMemory(userId, content) {
  const [embedding, extracted] = await Promise.all([
    generateEmbedding(content),
    extractEntities(content)
  ]);

  const result = await pool.query(
    `INSERT INTO memories 
       (user_id, content, embedding, tags, entities, sentiment, importance)
     VALUES ($1, $2, $3::vector, $4, $5, $6, $7)
     RETURNING id, created_at`,
    [
      userId,
      content,
      JSON.stringify(embedding),
      JSON.stringify(extracted.tags || []),
      JSON.stringify(extracted.entities || {}),
      extracted.sentiment || 'neutral',
      extracted.importance || 3
    ]
  );
  return result.rows[0];
}

// ─── Proactive recall — same logic, NVIDIA embeddings ────────────────────────
export async function proactiveRecall(userId, currentInput) {
  const THRESHOLD = 0.78;
  const queryEmbedding = await generateEmbedding(currentInput);

  const result = await pool.query(
    `SELECT
       id, content, tags, entities, created_at,
       1 - (embedding <=> $1::vector) AS raw_similarity,
       CASE
         WHEN created_at > NOW() - INTERVAL '7 days'  THEN 0.05
         WHEN created_at > NOW() - INTERVAL '30 days' THEN 0.02
         ELSE 0
       END AS recency_boost
     FROM memories
     WHERE user_id = $2
       AND embedding IS NOT NULL
       AND created_at < NOW() - INTERVAL '2 minutes'
       AND 1 - (embedding <=> $1::vector) > 0.6
     ORDER BY (1 - (embedding <=> $1::vector)) +
       CASE
         WHEN created_at > NOW() - INTERVAL '7 days'  THEN 0.05
         WHEN created_at > NOW() - INTERVAL '30 days' THEN 0.02
         ELSE 0
       END DESC
     LIMIT 3`,
    [JSON.stringify(queryEmbedding), userId]
  );

  return result.rows
    .map(m => ({
      ...m,
      similarity_score: parseFloat(m.raw_similarity) + parseFloat(m.recency_boost)
    }))
    .filter(m => m.similarity_score >= THRESHOLD);
}

// ─── Semantic search ──────────────────────────────────────────────────────────
export async function searchMemories(userId, query, limit = 5) {
  const queryEmbedding = await generateEmbedding(query);

  const result = await pool.query(
    `SELECT id, content, tags, entities, created_at,
            1 - (embedding <=> $1::vector) AS similarity_score
     FROM memories
     WHERE user_id = $2 AND embedding IS NOT NULL
       AND 1 - (embedding <=> $1::vector) > 0.3
     ORDER BY similarity_score DESC
     LIMIT $3`,
    [JSON.stringify(queryEmbedding), userId, limit]
  );
  return result.rows;
}
