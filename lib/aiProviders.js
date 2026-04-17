// lib/aiProviders.js
// Central place to configure all AI providers
// Swap models here without touching business logic

import OpenAI from 'openai';

// OpenAI client — used ONLY for Whisper transcription now
export const openaiClient = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// NVIDIA client — same OpenAI SDK, different base URL
// This is the key insight: NVIDIA uses OpenAI-compatible API
export const nvidiaClient = new OpenAI({
  apiKey: process.env.NVIDIA_API_KEY,
  baseURL: 'https://integrate.api.nvidia.com/v1'
});

// Model config — change models here, nowhere else
export const MODELS = {
  // Embeddings — NVIDIA (free)
  embedding: 'nvidia/nv-embed-v1',
  embeddingDim: 4096,           // nv-embed-v1 outputs 4096 dimensions

  // Main brain — NVIDIA Llama (free tier)
  chat: 'meta/llama-3.3-70b-instruct',

  // Tagging + JSON extraction — NVIDIA (free)
  tagging: 'nvidia/dracarys-llama-3.1-70b-instruct',

  // Fast model for simple queries
  fast: 'deepseek-ai/deepseek-r1-distill-llama-8b',

  // Vision — for future wearable photo-to-memory feature
  vision: 'meta/llama-3.2-90b-vision-instruct',

  // Whisper stays on OpenAI — no free alternative yet
  transcription: 'whisper-1'
};
