// server.js
import dotenv from 'dotenv';
dotenv.config(); // Load environment variables FIRST

import express from "express";
import { createServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import bodyParser from "body-parser";
import cors from "cors";
import OpenAI from "openai";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { body, validationResult } from "express-validator";
import pino from "pino";
import multer from "multer";
import { Readable } from "stream";
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

import { instantiateSkills, chooseSkill } from "./skills/engine.js";
import { API_LIMITS, ERROR_CODES, OPENAI_CONFIG, SERVER_CONFIG } from "./lib/constants.js";
import { streamSpeech } from "./lib/tts.js";
import { loadSettings, saveSettings, updateSetting, getAvailableVoices } from "./lib/settings.js";
import { 
  saveMemory, 
  proactiveRecall, 
  searchMemories 
} from "./lib/memoryManager.js";
import { 
  buildSystemPrompt, 
  shouldSaveAsMemory 
} from "./lib/promptBuilder.js";
import { 
  getSession, 
  addToSession 
} from "./lib/sessionContext.js";
import { registerUser, loginUser, authMiddleware } from "./lib/auth.js";
import jwt from "jsonwebtoken";
import { routeAndComplete, routeAndStream } from "./lib/modelRouter.js";
import { pool } from "./db/connection.js";

// -----------------------------
// SECURITY: Validate required environment variables
// -----------------------------
if (!process.env.OPENAI_API_KEY) {
  console.error('FATAL: OPENAI_API_KEY not set. Please check your .env file.');
  process.exit(1);
}

if (!process.env.JWT_SECRET) {
  console.error('FATAL: JWT_SECRET not set. Please check your .env file.');
  process.exit(1);
}

// -----------------------------
// LOGGING SETUP
// -----------------------------
const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

// -----------------------------
// RATE LIMITING
// -----------------------------
const chatLimiter = rateLimit({
  windowMs: API_LIMITS.RATE_LIMIT_WINDOW_MS,
  max: API_LIMITS.RATE_LIMIT_MAX_REQUESTS,
  message: {
    error: 'Too many requests',
    code: ERROR_CODES.RATE_LIMIT_EXCEEDED
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const transcribeLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // limit each IP to 10 transcriptions per minute
  message: {
    error: 'Too many transcription requests',
    code: ERROR_CODES.RATE_LIMIT_EXCEEDED
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const speakLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // limit each IP to 30 TTS requests per minute
  message: {
    error: 'Too many TTS requests',
    code: ERROR_CODES.RATE_LIMIT_EXCEEDED
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const app = express();
const httpServer = createServer(app);
const io = new SocketServer(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || '*',
    credentials: true
  }
});

const PORT = process.env.PORT || SERVER_CONFIG.DEFAULT_PORT;

// -----------------------------
// SECURITY MIDDLEWARE
// -----------------------------
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(bodyParser.json({ limit: API_LIMITS.MAX_BODY_SIZE }));
app.use(bodyParser.urlencoded({ extended: true, limit: API_LIMITS.MAX_BODY_SIZE }));

// -----------------------------
// MULTER SETUP FOR AUDIO UPLOADS
// -----------------------------
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25MB max file size
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/ogg'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only audio files are allowed.'));
    }
  }
});

app.use(express.static("public")); // Keep for now, will be removed in Phase 2

// Get __dirname equivalent for ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Favicon endpoint
app.get('/favicon.svg', (req, res) => {
  res.setHeader('Content-Type', 'image/svg+xml');
  res.sendFile(join(__dirname, 'public', 'favicon.svg'));
});

app.get('/favicon.ico', (req, res) => {
  res.setHeader('Content-Type', 'image/svg+xml');
  res.sendFile(join(__dirname, 'public', 'favicon.svg'));
});

// -----------------------------
// HEALTH CHECK ROUTE
// -----------------------------
app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    const uptime = Math.floor(process.uptime());
    res.json({ 
      status: 'ok', 
      db: 'connected', 
      uptime: uptime,
      version: '1.0.0',
      timestamp: new Date().toISOString() 
    });
  } catch (err) {
    res.status(500).json({ status: 'error', db: 'disconnected' });
  }
});

// -----------------------------
// LOAD SKILLS
// -----------------------------
let SKILLS = [];
(async () => {
  try {
    SKILLS = await instantiateSkills();
    logger.info({ skills: SKILLS.map((s) => s.name) }, "Skills loaded");
  } catch (err) {
    logger.error({ error: err.message }, "Failed to load skills");
  }
})();

// -----------------------------
// OPENAI CLIENT (required)
// -----------------------------
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
logger.info("OpenAI client initialized");

// -----------------------------
// ELEVENLABS TTS (optional)
// -----------------------------
if (process.env.ELEVENLABS_API_KEY) {
  logger.info("ElevenLabs TTS: configured");
} else {
  logger.info("ElevenLabs TTS: not configured, will use browser fallback");
}

// -----------------------------
// LOCAL COMMANDS (Fallback)
// -----------------------------
function localCommand(message) {
  const msg = (message || "").toLowerCase();

  if (msg.includes("time")) {
    return `⏰ Current time: ${new Date().toLocaleTimeString()}`;
  }


  if (msg.includes("hello") || msg.includes("hi") || msg.includes("hey aura")) {
    return `Hey! I'm AURA — your smart study buddy. How can I help you today?`;
  }

  return null;
}

// -----------------------------
// SMART OFFLINE REPLIES
// -----------------------------
function smartOfflineReply(message) {
  const replies = [
    `Hmm, I'm not sure about "${message}", but you can try commands like "time" or check your notes.`,
    `I couldn't find an answer for "${message}". Want to try another query or use your notes?`,
    `Oops! "${message}" is new to me. Maybe check your notes or ask a simple command like "time".`,
  ];
  return replies[Math.floor(Math.random() * replies.length)];
}

// -----------------------------
// CHAT ENDPOINT
// -----------------------------
const chatValidation = [
  body('message')
    .isString()
    .trim()
    .isLength({ min: API_LIMITS.MIN_MESSAGE_LENGTH, max: API_LIMITS.MAX_MESSAGE_LENGTH })
    .withMessage(`Message must be a string between ${API_LIMITS.MIN_MESSAGE_LENGTH} and ${API_LIMITS.MAX_MESSAGE_LENGTH} characters`)
];

app.post("/chat", chatLimiter, chatValidation, authMiddleware, async (req, res) => {
  const { message, sessionId } = req.body;
  const userId = req.user?.id || 'default-user';
  const userName = req.user?.name || 'User';

  if (!message?.trim()) {
    return res.status(400).json({ error: 'Message is required' });
  }

  try {
    // Fire proactive recall and get session in parallel
    const [recalledMemories, sessionHistory] = await Promise.all([
      proactiveRecall(userId, message),
      getSession(sessionId || 'default')
    ]);

    // Build prompt with injected memories
    const systemPrompt = buildSystemPrompt(userName, recalledMemories);

    // Build GPT messages array
    const messages = [
      { role: 'system', content: systemPrompt },
      ...sessionHistory,
      { role: 'user', content: message }
    ];

    // Call NVIDIA model via router
    const { content: reply, model: usedModel } = await routeAndComplete(
      messages,
      recalledMemories
    );

    // Log which model handled this (useful for tuning)
    console.log(`[${usedModel}] responded to: "${message.slice(0, 40)}..."`);

    // Update session
    addToSession(sessionId || 'default', 'user', message);
    addToSession(sessionId || 'default', 'assistant', reply);

    // Save meaningful messages as memories (async, non-blocking)
    if (shouldSaveAsMemory(message)) {
      saveMemory(userId, message).catch(err =>
        console.error('Memory save failed:', err)
      );
    }

    // Return reply + recall metadata
    res.json({
      reply,
      model: usedModel,
      recalledMemories: recalledMemories.map(m => ({
        id: m.id,
        content: m.content,
        similarity: Math.round(m.similarity_score * 100),
        createdAt: m.created_at,
        tags: m.tags
      })),
      proactivelyRecalled: recalledMemories.length > 0
    });

  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ error: 'AURA encountered an error' });
  }
});

// -----------------------------
// MEMORY ENDPOINTS
// -----------------------------
app.post('/memory', authMiddleware, async (req, res) => {
  const { content } = req.body;
  const userId = req.user?.id || 'default-user';
  if (!content?.trim()) return res.status(400).json({ error: 'Content required' });
  try {
    const saved = await saveMemory(userId, content);
    res.json({ success: true, memoryId: saved.id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save memory' });
  }
});

app.get('/memory/search', authMiddleware, async (req, res) => {
  const { q } = req.query;
  const userId = req.user?.id || 'default-user';
  if (!q?.trim()) return res.status(400).json({ error: 'Query required' });
  try {
    const results = await searchMemories(userId, q, 10);
    res.json({ results });
  } catch (err) {
    res.status(500).json({ error: 'Search failed' });
  }
});

// -----------------------------
// MEMORY DEBUG ENDPOINT (Development Only)
// -----------------------------
app.get('/memory/debug', authMiddleware, async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ error: 'Debug not available in production' });
  }
  const { q } = req.query;
  const userId = req.user?.id || 'default-user';

  if (!q?.trim()) return res.status(400).json({ error: 'Query required' });
  
  try {
    const { generateEmbedding } = await import('./lib/memoryManager.js');
    const queryEmbedding = await generateEmbedding(q);

    const result = await pool.query(
      `SELECT
         id,
         LEFT(content, 100) AS preview,
         created_at,
         1 - (embedding <=> $1::vector) AS similarity
       FROM memories
     WHERE user_id = $2
     ORDER BY similarity DESC
     LIMIT 10`,
      [JSON.stringify(queryEmbedding), userId]
    );

    res.json({
      query: q,
      threshold: 0.78,
      results: result.rows.map(r => ({
        preview: r.preview,
        similarity: parseFloat(r.similarity).toFixed(4),
        wouldRecall: parseFloat(r.similarity) >= 0.78,
        age: r.created_at
      }))
    });
  } catch (err) {
    console.error('Memory debug error:', err);
    res.status(500).json({ error: 'Debug query failed' });
  }
});

// -----------------------------
// MEMORY ALL ENDPOINT
// -----------------------------
app.get('/memory/all', authMiddleware, async (req, res) => {
  const userId = req.user?.id || 'default-user';
  const { tag, person, limit = 50, offset = 0 } = req.query;

  let query = `SELECT id, content, tags, entities, sentiment, importance, created_at
               FROM memories WHERE user_id = $1`;
  const params = [userId];
  let idx = 2;

  if (tag) {
    query += ` AND tags @> $${idx}::jsonb`;
    params.push(JSON.stringify([tag]));
    idx++;
  }
  if (person) {
    query += ` AND entities->'people' @> $${idx}::jsonb`;
    params.push(JSON.stringify([person]));
    idx++;
  }

  query += ` ORDER BY created_at DESC LIMIT $${idx} OFFSET $${idx+1}`;
  params.push(parseInt(limit), parseInt(offset));

  const result = await pool.query(query, params);

  const countResult = await pool.query(
    'SELECT COUNT(*) FROM memories WHERE user_id = $1', [userId]
  );

  res.json({
    memories: result.rows,
    total: parseInt(countResult.rows[0].count)
  });
});

// -----------------------------
// MEMORY STATS ENDPOINT
// -----------------------------
app.get('/memory/stats', authMiddleware, async (req, res) => {
  const userId = req.user?.id || 'default-user';

  const [total, recent, people, tags] = await Promise.all([
    pool.query('SELECT COUNT(*) FROM memories WHERE user_id = $1', [userId]),
    pool.query('SELECT COUNT(*) FROM memories WHERE user_id = $1 AND created_at > NOW() - INTERVAL \'7 days\'', [userId]),
    pool.query(`SELECT DISTINCT jsonb_array_elements_text(entities->'people') AS person FROM memories WHERE user_id = $1 AND entities->'people' IS NOT NULL`, [userId]),
    pool.query(`SELECT DISTINCT jsonb_array_elements_text(tags) AS tag FROM memories WHERE user_id = $1`, [userId]),
  ]);

  res.json({
    totalMemories: parseInt(total.rows[0].count),
    memoriesThisWeek: parseInt(recent.rows[0].count),
    uniquePeople: people.rows.map(r => r.person),
    topTags: tags.rows.map(r => r.tag).slice(0, 20)
  });
});

// -----------------------------
// MEMORY GRAPH ENDPOINT
// -----------------------------
app.get('/memory/graph', authMiddleware, async (req, res) => {
  const userId = req.user?.id || 'default-user';

  const memories = await pool.query(
    `SELECT id, LEFT(content, 80) AS preview, tags, entities, created_at, importance
     FROM memories WHERE user_id = $1 ORDER BY created_at DESC LIMIT 100`,
    [userId]
  );

  const nodes = memories.rows.map(m => ({
    id: m.id,
    preview: m.preview,
    tags: m.tags || [],
    people: m.entities?.people || [],
    projects: m.entities?.projects || [],
    importance: m.importance || 3,
    created_at: m.created_at
  }));

  const links = [];
  const seen = new Set();

  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j];
      const sharedPeople = a.people.filter(p => b.people.includes(p));
      const sharedTags = a.tags.filter(t => b.tags.includes(t));
      const sharedProjects = a.projects.filter(p => b.projects.includes(p));

      const strength = sharedPeople.length * 3 + sharedProjects.length * 2 + sharedTags.length;

      if (strength > 0) {
        const key = [a.id, b.id].sort().join('-');
        if (!seen.has(key)) {
          seen.add(key);
          links.push({
            source: a.id, 
            target: b.id, 
            strength,
            shared: [...sharedPeople, ...sharedProjects, ...sharedTags].slice(0, 3)
          });
        }
      }
    }
  }

  res.json({ nodes, links });
});

// -----------------------------
// AUTH ENDPOINTS
// -----------------------------
app.post('/auth/register', async (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !password || !name) return res.status(400).json({ error: 'All fields required' });
  try {
    const result = await registerUser(email, password, name);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
  try {
    const result = await loginUser(email, password);
    res.json(result);
  } catch (err) {
    res.status(401).json({ error: err.message });
  }
});

// -----------------------------
// SESSION MANAGEMENT ENDPOINTS
// -----------------------------
app.delete('/session/:sessionId', authMiddleware, async (req, res) => {
  try {
    await clearSession(req.params.sessionId);
    res.json({ cleared: true });
  } catch (err) {
    console.error('Session clear error:', err);
    res.status(500).json({ error: 'Failed to clear session' });
  }
});

// -----------------------------
// VOICE ENDPOINT (Whisper API)
// -----------------------------
app.post('/voice', authMiddleware, upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No audio file provided' });
    }

    const audioBuffer = req.file.buffer;
    const blob = new Blob([audioBuffer], { type: 'audio/webm' });
    const file = new File([blob], 'audio.webm', { type: 'audio/webm' });
    
    const transcription = await openai.audio.transcriptions.create({
      file: file,
      model: 'whisper-1',
    });
    
    res.json({ transcript: transcription.text });
  } catch (err) {
    console.error('Whisper error:', err);
    res.status(500).json({ error: 'Transcription failed' });
  }
});

// -----------------------------
// TRANSCRIBE ENDPOINT (Whisper API)
// -----------------------------
const transcribeValidation = [
  body('language')
    .optional()
    .isString()
    .isLength({ min: 2, max: 10 })
    .withMessage('Language must be a string between 2 and 10 characters')
];

app.post("/api/transcribe", upload.single('audio'), transcribeLimiter, transcribeValidation, async (req, res) => {
  try {
    // Validate file exists
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No audio file provided',
        code: ERROR_CODES.VALIDATION_ERROR
      });
    }

    // Validate other inputs
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Invalid input',
        details: errors.array(),
        code: ERROR_CODES.VALIDATION_ERROR
      });
    }

    const { buffer, mimetype, size } = req.file;
    const language = req.body.language || 'en';

    logger.info({ 
      fileSize: size, 
      mimetype, 
      language,
      duration: req.body.duration 
    }, "Processing audio transcription");

    // Create a readable stream from buffer
    const audioStream = new Readable();
    audioStream.push(buffer);
    audioStream.push(null);

    try {
      const transcription = await openai.audio.transcriptions.create({
        file: audioStream,
        model: "whisper-1",
        language: language,
        response_format: "json",
        temperature: 0.0,
      });

      const transcript = transcription.text?.trim();
      
      if (!transcript) {
        return res.status(400).json({
          success: false,
          error: 'No speech detected in audio',
          code: 'NO_SPEECH_DETECTED'
        });
      }

      logger.info({ 
        transcriptLength: transcript.length,
        language 
      }, "Audio transcription completed");

      return res.json({
        success: true,
        data: {
          transcript,
          language,
          duration: req.body.duration || null
        }
      });

    } catch (whisperErr) {
      logger.error({ 
        error: whisperErr.message,
        type: whisperErr.type || 'unknown'
      }, "Whisper API error");

      // Handle specific Whisper errors
      if (whisperErr.message?.includes('file too large')) {
        return res.status(400).json({
          success: false,
          error: 'Audio file too large. Maximum size is 25MB.',
          code: 'FILE_TOO_LARGE'
        });
      }

      if (whisperErr.message?.includes('invalid audio format')) {
        return res.status(400).json({
          success: false,
          error: 'Invalid audio format. Please use WebM, MP4, WAV, or OGG.',
          code: 'INVALID_AUDIO_FORMAT'
        });
      }

      return res.status(500).json({
        success: false,
        error: 'Transcription service temporarily unavailable',
        code: ERROR_CODES.INTERNAL_ERROR
      });
    }

  } catch (err) {
    logger.error({ error: err.message }, "Transcription server error");
    return res.status(500).json({ 
      success: false, 
      error: 'Something went wrong during transcription',
      code: ERROR_CODES.INTERNAL_ERROR
    });
  }
});

// -----------------------------
// SPEAK ENDPOINT (ElevenLabs TTS)
// -----------------------------
const speakValidation = [
  body('text')
    .isString()
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('Text must be a string between 1 and 500 characters'),
  body('voiceId')
    .optional()
    .isString()
    .isLength({ min: 1, max: 50 })
    .withMessage('Voice ID must be a string between 1 and 50 characters')
];

app.post("/api/speak", speakLimiter, speakValidation, async (req, res) => {
  try {
    // Validate inputs
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Invalid input',
        details: errors.array(),
        code: ERROR_CODES.VALIDATION_ERROR
      });
    }

    const { text, voiceId } = req.body;

    logger.info({ 
      textLength: text.length,
      voiceId: voiceId || 'default',
      userAgent: req.get('User-Agent')
    }, "TTS: Processing speech request");

    try {
      // Get audio stream from ElevenLabs
      const audioStream = await streamSpeech(text, voiceId || process.env.ELEVENLABS_DEFAULT_VOICE);

      // Set appropriate headers for streaming audio
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Transfer-Encoding', 'chunked');

      // Pipe the audio stream directly to the response
      audioStream.pipe(res);

      // Handle stream errors
      audioStream.on('error', (streamError) => {
        logger.error({ 
          error: streamError.message,
          textLength: text.length 
        }, "TTS: Audio stream error");
        
        if (!res.headersSent) {
          res.status(502).json({
            success: false,
            error: 'Audio streaming failed',
            code: 'TTS_STREAM_ERROR'
          });
        }
      });

      // Log successful completion
      audioStream.on('end', () => {
        logger.info({ 
          textLength: text.length,
          voiceId: voiceId || 'default'
        }, "TTS: Audio streaming completed");
      });

    } catch (ttsError) {
      // Handle specific TTS errors
      if (ttsError.code === 'TTS_NOT_CONFIGURED') {
        return res.status(501).json({
          success: false,
          error: 'TTS service not configured. Please add ELEVENLABS_API_KEY to environment.',
          code: 'TTS_NOT_CONFIGURED'
        });
      }

      if (ttsError.status === 401) {
        return res.status(502).json({
          success: false,
          error: 'TTS service authentication failed',
          code: 'TTS_AUTH_ERROR'
        });
      }

      if (ttsError.status === 429) {
        return res.status(429).json({
          success: false,
          error: 'TTS service rate limit exceeded',
          code: 'TTS_RATE_LIMIT'
        });
      }

      if (ttsError.status === 404) {
        return res.status(400).json({
          success: false,
          error: 'Voice not found',
          code: 'TTS_VOICE_NOT_FOUND'
        });
      }

      // Generic TTS error
      logger.error({ 
        error: ttsError.message,
        code: ttsError.code,
        textLength: text.length 
      }, "TTS: Service error");

      return res.status(502).json({
        success: false,
        error: 'TTS service temporarily unavailable',
        code: 'TTS_SERVICE_ERROR'
      });
    }

  } catch (err) {
    logger.error({ error: err.message }, "TTS: Server error");
    return res.status(500).json({ 
      success: false, 
      error: 'Something went wrong during speech synthesis',
      code: ERROR_CODES.INTERNAL_ERROR
    });
  }
});

// -----------------------------
// SETTINGS ENDPOINTS
// -----------------------------
const settingsLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // limit each IP to 100 settings requests per minute
  message: {
    error: 'Too many settings requests',
    code: ERROR_CODES.RATE_LIMIT_EXCEEDED
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// GET /api/settings - Load user settings
app.get("/api/settings", settingsLimiter, async (req, res) => {
  try {
    const settings = await loadSettings();
    
    logger.info({ 
      userAgent: req.get('User-Agent')
    }, "Settings: Loaded user settings");
    
    return res.json({
      success: true,
      data: settings
    });
    
  } catch (error) {
    logger.error({ error: error.message }, "Settings: Failed to load settings");
    return res.status(500).json({
      success: false,
      error: 'Failed to load settings',
      code: ERROR_CODES.INTERNAL_ERROR
    });
  }
});

// PUT /api/settings - Update user settings
app.put("/api/settings", settingsLimiter, [
  body('category')
    .isString()
    .isIn(['voice', 'transcription', 'ui', 'behavior'])
    .withMessage('Category must be voice, transcription, ui, or behavior'),
  body('key')
    .isString()
    .isLength({ min: 1, max: 50 })
    .withMessage('Key must be a string between 1 and 50 characters'),
  body('value')
    .custom((value, { req }) => {
    const category = req.body.category;
    
      // Validate based on category
      if (category === 'voice') {
        if (req.body.key === 'speechRate' && (value < 0.25 || value > 4.0)) {
          throw new Error('Speech rate must be between 0.25 and 4.0');
        }
        if (req.body.key === 'speechPitch' && (value < 0.5 || value > 2.0)) {
          throw new Error('Speech pitch must be between 0.5 and 2.0');
        }
        if (req.body.key === 'speechVolume' && (value < 0 || value > 1.0)) {
          throw new Error('Speech volume must be between 0 and 1.0');
        }
        if (req.body.key === 'preferredVoice' && typeof value !== 'string') {
          throw new Error('Preferred voice must be a string');
        }
      }
      
      if (category === 'transcription') {
        if (req.body.key === 'silenceTimeout' && (value < 500 || value > 5000)) {
          throw new Error('Silence timeout must be between 500 and 5000ms');
        }
        if (req.body.key === 'preferredMode' && !['whisper', 'webspeech'].includes(value)) {
          throw new Error('Preferred mode must be whisper or webspeech');
        }
      }
      
      return true;
    })
    .withMessage('Invalid value for setting')
], async (req, res) => {
  try {
    // Validate inputs
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Invalid input',
        details: errors.array(),
        code: ERROR_CODES.VALIDATION_ERROR
      });
    }

    const { category, key, value } = req.body;
    
    const success = await updateSetting(category, key, value);
    
    if (success) {
      logger.info({ 
        category, 
        key, 
        value,
        userAgent: req.get('User-Agent')
      }, "Settings: Updated user setting");
      
      return res.json({
        success: true,
        data: { category, key, value }
      });
    } else {
      return res.status(500).json({
        success: false,
        error: 'Failed to update setting',
        code: ERROR_CODES.INTERNAL_ERROR
      });
    }
    
  } catch (error) {
    logger.error({ error: error.message }, "Settings: Failed to update setting");
    return res.status(500).json({
      success: false,
      error: 'Failed to update setting',
      code: ERROR_CODES.INTERNAL_ERROR
    });
  }
});

// GET /api/voices - Get available voices
app.get("/api/voices", settingsLimiter, async (req, res) => {
  try {
    const voices = await getAvailableVoices();
    
    logger.info({ 
      voiceCount: voices.length,
      userAgent: req.get('User-Agent')
    }, "Settings: Retrieved available voices");
    
    return res.json({
      success: true,
      data: voices
    });
    
  } catch (error) {
    logger.error({ error: error.message }, "Settings: Failed to get voices");
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve voices',
      code: ERROR_CODES.INTERNAL_ERROR
    });
  }
});

// POST /api/settings/reset - Reset settings to defaults
app.post("/api/settings/reset", settingsLimiter, async (req, res) => {
  try {
    const { resetSettings } = await import('./lib/settings.js');
    const success = await resetSettings();
    
    if (success) {
      logger.info({ 
        userAgent: req.get('User-Agent')
      }, "Settings: Reset to defaults");
      
      return res.json({
        success: true,
        data: { message: 'Settings reset to defaults' }
      });
    } else {
      return res.status(500).json({
        success: false,
        error: 'Failed to reset settings',
        code: ERROR_CODES.INTERNAL_ERROR
      });
    }
    
  } catch (error) {
    logger.error({ error: error.message }, "Settings: Failed to reset");
    return res.status(500).json({
      success: false,
      error: 'Failed to reset settings',
      code: ERROR_CODES.INTERNAL_ERROR
    });
  }
});

// ── Explicit memory save endpoint (user says "remember this") ─────────────────
app.post("/memory", async (req, res) => {
  const { content } = req.body;
  const userId = req.body.userId || 'demo-user';

  if (!content?.trim()) {
    return res.status(400).json({ error: 'Content is required' });
  }

  try {
    const saved = await saveMemory(userId, content);
    res.json({ success: true, memoryId: saved.id });
  } catch (err) {
    console.error('Memory save error:', err);
    res.status(500).json({ error: 'Failed to save memory' });
  }
});

// ── Semantic search endpoint (powers the dashboard search bar) ────────────────
app.get("/memory/search", async (req, res) => {
  const { q } = req.query;
  const userId = req.query.userId || 'demo-user';

  if (!q?.trim()) {
    return res.status(400).json({ error: 'Query required' });
  }

  try {
    const results = await searchMemories(userId, q, 10);
    res.json({ success: true, data: results });
  } catch (err) {
    console.error('Search error:', err);
    res.status(500).json({ error: 'Search failed' });
  }
});

// ── Delete memory endpoint ────────────────────────────────────────────────────
app.delete("/memory/:id", authMiddleware, async (req, res) => {
  const { id } = req.params;
  const userId = req.user?.id || 'default-user';

  if (!id) {
    return res.status(400).json({ error: 'Memory ID required' });
  }

  try {
    const result = await pool.query(
      'DELETE FROM memories WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Memory not found' });
    }

    res.json({ success: true, deletedId: id });
  } catch (err) {
    console.error('Memory delete error:', err);
    res.status(500).json({ error: 'Failed to delete memory' });
  }
});

// ── Health status endpoint ────────────────────────────────────────────────────
app.get('/status', async (req, res) => {
  try {
    const uptime = process.uptime();
    await pool.query('SELECT 1');
    res.json({
      status: 'ok',
      db: 'connected',
      uptime: Math.floor(uptime),
      version: '1.0.0',
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({
      status: 'error',
      db: 'disconnected',
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString()
    });
  }
});

// ── Global error handler ──────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  logger.error({ error: err.message, stack: err.stack }, "Unhandled error");
  const status = err.status || 500;
  const message = err.message || 'Internal server error';
  res.status(status).json({
    error: message,
    code: err.code || 'INTERNAL_ERROR',
    timestamp: new Date().toISOString()
  });
});

// ── 404 handler ───────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    path: req.path,
    method: req.method
  });
});

// -----------------------------
// WEBSOCKET AUTHENTICATION MIDDLEWARE
// -----------------------------
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error('Authentication required'));
  try {
    const user = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = user;
    next();
  } catch {
    next(new Error('Invalid token'));
  }
});

// -----------------------------
// WEBSOCKET CONNECTION HANDLER
// -----------------------------
io.on('connection', (socket) => {
  console.log('Socket connected:', socket.user.name);

  socket.on('chat:message', async (data) => {
    const { message, sessionId } = data;
    const userId = socket.user.id;
    const userName = socket.user.name;

    try {
      socket.emit('chat:typing', { typing: true });

      const [recalledMemories, sessionHistory] = await Promise.all([
        proactiveRecall(userId, message),
        getSession(sessionId || socket.id)
      ]);

      const systemPrompt = buildSystemPrompt(userName, recalledMemories);
      const messages = [
        { role: 'system', content: systemPrompt },
        ...sessionHistory,
        { role: 'user', content: message }
      ];

      // Stream response word by word using NVIDIA router
      let fullReply = '';
      await routeAndStream(
        messages,
        recalledMemories,
        (token) => {
          fullReply += token;
          socket.emit('chat:token', { token });
        },
        (finalReply, usedModel) => {
          console.log(`[${usedModel}] streamed response to: "${message.slice(0, 40)}..."`);
          socket.emit('chat:done', {
            recalledMemories: recalledMemories.map(m => ({
              id: m.id,
              content: m.content,
              similarity: Math.round(m.similarity_score * 100),
              createdAt: m.created_at
            })),
            proactivelyRecalled: recalledMemories.length > 0
          });
        }
      );

      socket.emit('chat:typing', { typing: false });

      addToSession(sessionId || socket.id, 'user', message);
      addToSession(sessionId || socket.id, 'assistant', fullReply);

      if (shouldSaveAsMemory(message)) {
        saveMemory(userId, message).catch(console.error);
      }

    } catch (err) {
      socket.emit('chat:error', { error: 'AURA encountered an error' });
    }
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected:', socket.user.name);
  });
});

// -----------------------------
// GLOBAL ERROR HANDLER
// -----------------------------
app.use((err, req, res, next) => {
  console.error('Global error handler:', err);
  
  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: err.message });
  }
  
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ error: 'Invalid token' });
  }
  
  if (err.code === '23505') { // PostgreSQL unique violation
    return res.status(400).json({ error: 'Resource already exists' });
  }
  
  res.status(500).json({ error: 'Internal server error' });
});

// -----------------------------
// START SERVER
// -----------------------------
httpServer.listen(PORT, () => {
  logger.info({ port: PORT }, "AURA server started");
});
