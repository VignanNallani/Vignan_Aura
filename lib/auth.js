import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from '../db/connection.js';
import dotenv from 'dotenv';
dotenv.config(); // Load env vars here

const SALT_ROUNDS = 10;
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES = '30d';

console.log('🔑 Auth module - JWT_SECRET check:', {
  hasSecret: !!JWT_SECRET,
  length: JWT_SECRET ? JWT_SECRET.length : 0,
  preview: JWT_SECRET ? JWT_SECRET.substring(0, 10) + '...' : 'NULL'
});

export async function registerUser(email, password, name) {
  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) throw new Error('Email already registered');
  
  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  
  // Generate username from name if provided, otherwise from email
  let username;
  if (name) {
    username = name.toLowerCase().replace(/\s+/g, '_') + '_' + Date.now().toString().slice(-4);
  } else {
    username = email.split('@')[0] + '_' + Date.now().toString().slice(-4);
  }
  
  const result = await pool.query(
    'INSERT INTO users (email, password_hash, name, username) VALUES ($1, $2, $3, $4) RETURNING id, email, name, username',
    [email, hash, name, username]
  );
  
  const user = result.rows[0];
  const token = jwt.sign({ id: user.id, email: user.email, name: user.name, username: user.username }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
  return { user, token };
}

export async function loginUser(email, password) {
  const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  if (result.rows.length === 0) throw new Error('Invalid credentials');
  
  const user = result.rows[0];
  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) throw new Error('Invalid credentials');
  
  const token = jwt.sign({ id: user.id, email: user.email, name: user.name, username: user.username }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
  return { user: { id: user.id, email: user.email, name: user.name, username: user.username }, token };
}

export function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  try {
    const token = header.split(' ')[1];
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}
