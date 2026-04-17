// lib/constants.js

export const API_LIMITS = {
  MAX_MESSAGE_LENGTH: 2000,
  MIN_MESSAGE_LENGTH: 1,
  RATE_LIMIT_WINDOW_MS: 60 * 1000, // 1 minute
  RATE_LIMIT_MAX_REQUESTS: 20,
  MAX_BODY_SIZE: '10mb'
};

export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  AUTH_REQUIRED: 'AUTH_REQUIRED',
  INVALID_TOKEN: 'INVALID_TOKEN'
};

export const MEMORY_CATEGORIES = {
  COLOR: 'color',
  SPORT: 'sport',
  FOOD: 'food',
  MOVIE: 'movie',
  SONG: 'song',
  PLACE: 'place',
  HOBBY: 'hobby',
  GENERAL: 'general'
};

export const OPENAI_CONFIG = {
  MODEL: 'gpt-4o-mini',
  MAX_TOKENS: 600,
  SYSTEM_PROMPT: 'You are AURA, a friendly AI assistant created by Vignan. Be concise, helpful, and friendly.'
};

export const SERVER_CONFIG = {
  DEFAULT_PORT: 3000,
  DEFAULT_ORIGINS: ['http://localhost:3000']
};
