import { pool } from '../db/connection.js';
import OpenAI from 'openai';
import dotenv from 'dotenv';
dotenv.config();

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function backfill() {
  const result = await pool.query(
    `SELECT id, content FROM memories WHERE tags = '[]'::jsonb OR tags IS NULL` 
  );
  console.log(`Backfilling ${result.rows.length} memories...`);

  for (const memory of result.rows) {
    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini', max_tokens: 300, temperature: 0,
        messages: [
          { role: 'system', content: 'Extract tags and entities from this memory. Return JSON: { tags: [], entities: {}, sentiment: "", importance: 1-5 }' },
          { role: 'user', content: memory.content }
        ]
      });
      const raw = response.choices[0].message.content.replace(/```json|```/g,'').trim();
      const parsed = JSON.parse(raw);

      await pool.query(
        `UPDATE memories SET tags=$1, entities=$2, sentiment=$3, importance=$4 WHERE id=$5`,
        [JSON.stringify(parsed.tags||[]), JSON.stringify(parsed.entities||{}),
         parsed.sentiment||'neutral', parsed.importance||3, memory.id]
      );
      console.log(`Tagged memory ${memory.id}: [${parsed.tags.join(', ')}]`);
      await new Promise(r => setTimeout(r, 200));
    } catch (err) {
      console.error(`Failed memory ${memory.id}:`, err.message);
    }
  }
  console.log('Backfill complete.');
  process.exit(0);
}

backfill();
