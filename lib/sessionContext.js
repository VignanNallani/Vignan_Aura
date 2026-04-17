import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
const SESSION_TTL = 60 * 30; // 30 minutes in seconds
const MAX_MESSAGES = 12;

redis.on('error', (err) => console.error('Redis error:', err));

export async function getSession(sessionId) {
  try {
    const data = await redis.get(`session:${sessionId}`);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export async function addToSession(sessionId, role, content) {
  try {
    const key = `session:${sessionId}`;
    const existing = await redis.get(key);
    const messages = existing ? JSON.parse(existing) : [];

    messages.push({ role, content });

    const trimmed = messages.slice(-MAX_MESSAGES);
    await redis.setex(key, SESSION_TTL, JSON.stringify(trimmed));
  } catch (err) {
    console.error('Session save error:', err);
  }
}

export async function clearSession(sessionId) {
  await redis.del(`session:${sessionId}`);
}

export async function getSessionStats(sessionId) {
  const data = await redis.get(`session:${sessionId}`);
  const messages = data ? JSON.parse(data) : [];
  const ttl = await redis.ttl(`session:${sessionId}`);
  return { messageCount: messages.length, ttlSeconds: ttl };
}
