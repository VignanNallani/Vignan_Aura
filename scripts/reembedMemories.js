// scripts/reembedMemories.js
// Re-generates all embeddings using nv-embed-v1 (4096 dim)
// Run AFTER running the migration SQL above

import { nvidiaClient, MODELS } from '../lib/aiProviders.js';
import { pool } from '../db/connection.js';
import dotenv from 'dotenv';
dotenv.config();

async function reembed() {
  const result = await pool.query(
    `SELECT id, content FROM memories WHERE embedding IS NULL ORDER BY created_at ASC` 
  );

  console.log(`Re-embedding ${result.rows.length} memories with nv-embed-v1...`);

  let done = 0;
  for (const memory of result.rows) {
    try {
      const res = await nvidiaClient.embeddings.create({
        model: MODELS.embedding,
        input: memory.content.slice(0, 8000),
        encoding_format: 'float'
      });

      const embedding = res.data[0].embedding;

      await pool.query(
        `UPDATE memories SET embedding = $1::vector WHERE id = $2`,
        [JSON.stringify(embedding), memory.id]
      );

      done++;
      if (done % 5 === 0) console.log(`${done}/${result.rows.length} done`);

      // Rate limit safety — 200ms between calls
      await new Promise(r => setTimeout(r, 200));
    } catch (err) {
      console.error(`Failed memory ${memory.id}:`, err.message);
    }
  }

  console.log(`Done. ${done} memories re-embedded.`);
  process.exit(0);
}

reembed();
