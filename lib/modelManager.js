// AI Model Management System - Core Infrastructure for Voice AI Platform

import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import pino from 'pino';

const logger = pino({
  level: process.env.LOG_LEVEL || 'info'
});

export const MODEL_TYPES = {
  SPEECH_RECOGNITION: 'speech_recognition',
  TEXT_TO_SPEECH: 'text_to_speech',
  LANGUAGE_MODEL: 'language_model',
  VOICE_CLONING: 'voice_cloning',
  SENTIMENT_ANALYSIS: 'sentiment_analysis',
  INTENT_DETECTION: 'intent_detection'
};

export const MODEL_STATUS = {
  LOADING: 'loading',
  READY: 'ready',
  ERROR: 'error',
  TRAINING: 'training',
  UPDATING: 'updating'
};

export class AIModelManager {
  constructor() {
    this.models = new Map();
    this.modelRegistry = new Map();
    this.activeConnections = new Map();
    this.usageMetrics = new Map();
    this.modelConfigs = new Map();
    this.cache = new Map();
    this.maxCacheSize = 1000;
    this.cacheTTL = 300000; // 5 minutes
    this.isInitialized = false;
  }

  // Initialize the model manager
  async initialize() {
    if (this.isInitialized) return;
    
    logger.info('Initializing AI Model Manager...');
    
    // Create model directories
    await this.ensureModelDirectories();
    
    // Load model registry
    await this.loadModelRegistry();
    
    // Initialize default models
    await this.initializeDefaultModels();
    
    // Start cleanup tasks
    this.startCleanupTasks();
    
    this.isInitialized = true;
    logger.info('AI Model Manager initialized successfully');
  }

  // Ensure required directories exist
  async ensureModelDirectories() {
    const directories = [
      'data/models',
      'data/models/speech_recognition',
      'data/models/text_to_speech',
      'data/models/language_models',
      'data/models/voice_cloning',
      'data/model_cache',
      'data/model_logs',
      'data/model_metrics'
    ];
    
    for (const dir of directories) {
      try {
        await fs.mkdir(path.join(process.cwd(), dir), { recursive: true });
      } catch (error) {
        logger.error(`Failed to create directory ${dir}:`, error);
      }
    }
  }

  // Load model registry from disk
  async loadModelRegistry() {
    try {
      const registryPath = path.join(process.cwd(), 'data', 'model_registry.json');
      const registryData = await fs.readFile(registryPath, 'utf8');
      const registry = JSON.parse(registryData);
      
      for (const [modelId, config] of Object.entries(registry)) {
        this.modelRegistry.set(modelId, {
          ...config,
          status: MODEL_STATUS.LOADING
        });
      }
      
      logger.info(`Loaded ${this.modelRegistry.size} models from registry`);
    } catch (error) {
      logger.warn('No existing model registry found, creating new one');
      await this.createDefaultRegistry();
    }
  }

  // Create default model registry
  async createDefaultRegistry() {
    const defaultModels = {
      'whisper-large': {
        type: MODEL_TYPES.SPEECH_RECOGNITION,
        name: 'Whisper Large',
        description: 'OpenAI Whisper large model for speech recognition',
        provider: 'openai',
        version: '1.0',
        endpoint: 'https://api.openai.com/v1/audio/transcriptions',
        modelConfig: {
          language: 'en',
          temperature: 0.0,
          response_format: 'json'
        },
        pricing: {
          costPerMinute: 0.006,
          currency: 'USD'
        },
        capabilities: ['transcription', 'translation', 'language_detection'],
        supportedLanguages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko'],
        maxAudioLength: 300, // 5 minutes
        sampleRate: 16000,
        format: 'mp3'
      },
      'elevenlabs-rachel': {
        type: MODEL_TYPES.TEXT_TO_SPEECH,
        name: 'ElevenLabs Rachel',
        description: 'Premium female voice with emotional range',
        provider: 'elevenlabs',
        version: '1.0',
        endpoint: 'https://api.elevenlabs.io/v1/text-to-speech',
        modelConfig: {
          voice_id: '21m00Tcm4TlvDq8ikWAM',
          stability: 0.75,
          similarity_boost: 0.75,
          style: 0.0,
          use_speaker_boost: true
        },
        pricing: {
          costPerCharacter: 0.00030,
          currency: 'USD'
        },
        capabilities: ['tts', 'ssml', 'emotional_control'],
        supportedLanguages: ['en'],
        maxTextLength: 5000,
        sampleRate: 24000,
        format: 'mp3'
      },
      'gpt-4-turbo': {
        type: MODEL_TYPES.LANGUAGE_MODEL,
        name: 'GPT-4 Turbo',
        description: 'OpenAI GPT-4 Turbo for conversation and reasoning',
        provider: 'openai',
        version: '1.0',
        endpoint: 'https://api.openai.com/v1/chat/completions',
        modelConfig: {
          model: 'gpt-4-turbo-preview',
          temperature: 0.7,
          max_tokens: 4096,
          top_p: 1.0,
          frequency_penalty: 0.0,
          presence_penalty: 0.0
        },
        pricing: {
          costPerToken: 0.00001,
          currency: 'USD'
        },
        capabilities: ['text_generation', 'reasoning', 'code_generation', 'analysis'],
        supportedLanguages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko'],
        maxTokens: 4096,
        contextWindow: 128000
      }
    };
    
    for (const [modelId, config] of Object.entries(defaultModels)) {
      this.modelRegistry.set(modelId, {
        ...config,
        status: MODEL_STATUS.READY,
        createdAt: new Date().toISOString(),
        lastUsed: null,
        usageCount: 0,
        errorCount: 0
      });
    }
    
    await this.saveModelRegistry();
  }

  // Initialize default models
  async initializeDefaultModels() {
    for (const [modelId, config] of this.modelRegistry) {
      await this.loadModel(modelId);
    }
  }

  // Load a specific model
  async loadModel(modelId) {
    const modelConfig = this.modelRegistry.get(modelId);
    if (!modelConfig) {
      throw new Error(`Model ${modelId} not found in registry`);
    }
    
    logger.info(`Loading model: ${modelId}`);
    
    try {
      // Update status
      modelConfig.status = MODEL_STATUS.LOADING;
      
      // Create model instance based on type
      const model = await this.createModelInstance(modelConfig);
      
      // Store model instance
      this.models.set(modelId, model);
      
      // Update status
      modelConfig.status = MODEL_STATUS.READY;
      modelConfig.loadedAt = new Date().toISOString();
      
      logger.info(`Model ${modelId} loaded successfully`);
      
    } catch (error) {
      logger.error(`Failed to load model ${modelId}:`, error);
      modelConfig.status = MODEL_STATUS.ERROR;
      modelConfig.error = error.message;
      throw error;
    }
  }

  // Create model instance based on configuration
  async createModelInstance(config) {
    switch (config.type) {
      case MODEL_TYPES.SPEECH_RECOGNITION:
        return new SpeechRecognitionModel(config);
      case MODEL_TYPES.TEXT_TO_SPEECH:
        return new TextToSpeechModel(config);
      case MODEL_TYPES.LANGUAGE_MODEL:
        return new LanguageModel(config);
      default:
        throw new Error(`Unsupported model type: ${config.type}`);
    }
  }

  // Get model instance
  getModel(modelId) {
    const model = this.models.get(modelId);
    if (!model) {
      throw new Error(`Model ${modelId} not loaded`);
    }
    
    // Update usage metrics
    this.updateUsageMetrics(modelId);
    
    return model;
  }

  // Update usage metrics
  updateUsageMetrics(modelId) {
    const config = this.modelRegistry.get(modelId);
    if (config) {
      config.usageCount++;
      config.lastUsed = new Date().toISOString();
    }
    
    if (!this.usageMetrics.has(modelId)) {
      this.usageMetrics.set(modelId, {
        totalRequests: 0,
        totalTokens: 0,
        totalCost: 0,
        errors: 0,
        avgResponseTime: 0,
        lastUpdated: new Date().toISOString()
      });
    }
    
    const metrics = this.usageMetrics.get(modelId);
    metrics.totalRequests++;
    metrics.lastUpdated = new Date().toISOString();
  }

  // Process request through model
  async processRequest(modelId, input, options = {}) {
    const startTime = performance.now();
    
    try {
      const model = this.getModel(modelId);
      const result = await model.process(input, options);
      
      const endTime = performance.now();
      const responseTime = endTime - startTime;
      
      // Update metrics
      this.updateRequestMetrics(modelId, result, responseTime, null);
      
      return {
        success: true,
        data: result,
        metadata: {
          modelId,
          responseTime,
          timestamp: new Date().toISOString()
        }
      };
      
    } catch (error) {
      const endTime = performance.now();
      const responseTime = endTime - startTime;
      
      // Update error metrics
      this.updateRequestMetrics(modelId, null, responseTime, error);
      
      throw error;
    }
  }

  // Update request metrics
  updateRequestMetrics(modelId, result, responseTime, error) {
    const metrics = this.usageMetrics.get(modelId);
    if (!metrics) return;
    
    if (error) {
      metrics.errors++;
    } else {
      // Update token usage and cost
      if (result.tokens) {
        metrics.totalTokens += result.tokens;
      }
      if (result.cost) {
        metrics.totalCost += result.cost;
      }
      
      // Update average response time
      metrics.avgResponseTime = (metrics.avgResponseTime * (metrics.totalRequests - 1) + responseTime) / metrics.totalRequests;
    }
  }

  // Register new model
  async registerModel(modelConfig) {
    const modelId = modelConfig.id || this.generateModelId();
    
    // Validate configuration
    this.validateModelConfig(modelConfig);
    
    // Add to registry
    this.modelRegistry.set(modelId, {
      ...modelConfig,
      id: modelId,
      status: MODEL_STATUS.LOADING,
      createdAt: new Date().toISOString(),
      usageCount: 0,
      errorCount: 0
    });
    
    // Save registry
    await this.saveModelRegistry();
    
    // Load model
    await this.loadModel(modelId);
    
    logger.info(`Model ${modelId} registered and loaded successfully`);
    
    return modelId;
  }

  // Generate unique model ID
  generateModelId() {
    return `model_${crypto.randomUUID().slice(0, 8)}`;
  }

  // Validate model configuration
  validateModelConfig(config) {
    const requiredFields = ['type', 'name', 'provider', 'endpoint'];
    
    for (const field of requiredFields) {
      if (!config[field]) {
        throw new Error(`Missing required field: ${field}`);
      }
    }
    
    if (!Object.values(MODEL_TYPES).includes(config.type)) {
      throw new Error(`Invalid model type: ${config.type}`);
    }
  }

  // Save model registry to disk
  async saveModelRegistry() {
    const registryPath = path.join(process.cwd(), 'data', 'model_registry.json');
    const registry = Object.fromEntries(this.modelRegistry);
    
    await fs.writeFile(registryPath, JSON.stringify(registry, null, 2));
  }

  // Get model registry
  getRegistry() {
    return Object.fromEntries(this.modelRegistry);
  }

  // Get usage metrics
  getUsageMetrics() {
    return Object.fromEntries(this.usageMetrics);
  }

  // Get model status
  getModelStatus(modelId) {
    const config = this.modelRegistry.get(modelId);
    if (!config) {
      throw new Error(`Model ${modelId} not found`);
    }
    
    return {
      id: modelId,
      name: config.name,
      type: config.type,
      status: config.status,
      provider: config.provider,
      usageCount: config.usageCount,
      lastUsed: config.lastUsed,
      errorCount: config.errorCount,
      metrics: this.usageMetrics.get(modelId)
    };
  }

  // Start cleanup tasks
  startCleanupTasks() {
    // Clean up cache every 5 minutes
    setInterval(() => {
      this.cleanupCache();
    }, 300000);
    
    // Save metrics every 10 minutes
    setInterval(() => {
      this.saveMetrics();
    }, 600000);
  }

  // Clean up expired cache entries
  cleanupCache() {
    const now = Date.now();
    const expiredKeys = [];
    
    for (const [key, entry] of this.cache) {
      if (now - entry.timestamp > this.cacheTTL) {
        expiredKeys.push(key);
      }
    }
    
    expiredKeys.forEach(key => this.cache.delete(key));
    
    if (expiredKeys.length > 0) {
      logger.info(`Cleaned up ${expiredKeys.length} expired cache entries`);
    }
  }

  // Save metrics to disk
  async saveMetrics() {
    try {
      const metricsPath = path.join(process.cwd(), 'data', 'model_metrics.json');
      const metrics = Object.fromEntries(this.usageMetrics);
      
      await fs.writeFile(metricsPath, JSON.stringify(metrics, null, 2));
      logger.info('Model metrics saved successfully');
    } catch (error) {
      logger.error('Failed to save model metrics:', error);
    }
  }

  // Get available models by type
  getModelsByType(type) {
    const models = [];
    
    for (const [modelId, config] of this.modelRegistry) {
      if (config.type === type && config.status === MODEL_STATUS.READY) {
        models.push({
          id: modelId,
          name: config.name,
          description: config.description,
          provider: config.provider,
          capabilities: config.capabilities
        });
      }
    }
    
    return models;
  }

  // Get platform statistics
  getPlatformStats() {
    const totalModels = this.modelRegistry.size;
    const readyModels = Array.from(this.modelRegistry.values()).filter(m => m.status === MODEL_STATUS.READY).length;
    const totalRequests = Array.from(this.usageMetrics.values()).reduce((sum, m) => sum + m.totalRequests, 0);
    const totalTokens = Array.from(this.usageMetrics.values()).reduce((sum, m) => sum + m.totalTokens, 0);
    const totalCost = Array.from(this.usageMetrics.values()).reduce((sum, m) => sum + m.totalCost, 0);
    
    return {
      totalModels,
      readyModels,
      totalRequests,
      totalTokens,
      totalCost,
      uptime: this.isInitialized ? Date.now() - this.startTime : 0,
      cacheSize: this.cache.size,
      timestamp: new Date().toISOString()
    };
  }

  // Shutdown model manager
  async shutdown() {
    logger.info('Shutting down AI Model Manager...');
    
    // Save all data
    await this.saveModelRegistry();
    await this.saveMetrics();
    
    // Clear all models
    this.models.clear();
    this.cache.clear();
    
    this.isInitialized = false;
    
    logger.info('AI Model Manager shutdown complete');
  }
}

// Base Model Class
export class BaseModel {
  constructor(config) {
    this.config = config;
    this.id = config.id;
    this.type = config.type;
    this.provider = config.provider;
    this.endpoint = config.endpoint;
    this.modelConfig = config.modelConfig;
  }

  async process(input, options = {}) {
    throw new Error('process method must be implemented by subclass');
  }

  async validateInput(input) {
    if (!input) {
      throw new Error('Input cannot be empty');
    }
  }

  async validateOutput(output) {
    if (!output) {
      throw new Error('Output cannot be empty');
    }
  }

  calculateCost(input, output) {
    // Base implementation - override in subclasses
    return 0;
  }
}

// Speech Recognition Model
export class SpeechRecognitionModel extends BaseModel {
  async process(audioData, options = {}) {
    await this.validateInput(audioData);
    
    // Process audio through speech recognition
    const result = await this.transcribeAudio(audioData, options);
    
    await this.validateOutput(result);
    
    return {
      text: result.text,
      confidence: result.confidence,
      language: result.language,
      duration: result.duration,
      tokens: this.calculateTokens(result.text),
      cost: this.calculateCost(audioData, result)
    };
  }

  async transcribeAudio(audioData, options) {
    // Implementation would call actual speech recognition API
    // For now, return mock result
    return {
      text: 'Mock transcription result',
      confidence: 0.95,
      language: 'en',
      duration: audioData.duration || 10
    };
  }

  calculateTokens(text) {
    return Math.ceil(text.length / 4); // Rough estimate
  }

  calculateCost(audioData, result) {
    const duration = result.duration || 10;
    return duration * (this.config.pricing?.costPerMinute || 0.006);
  }
}

// Text-to-Speech Model
export class TextToSpeechModel extends BaseModel {
  async process(text, options = {}) {
    await this.validateInput(text);
    
    // Process text through TTS
    const result = await this.synthesizeSpeech(text, options);
    
    await this.validateOutput(result);
    
    return {
      audioData: result.audioData,
      format: result.format,
      sampleRate: result.sampleRate,
      duration: result.duration,
      tokens: this.calculateTokens(text),
      cost: this.calculateCost(text, result)
    };
  }

  async synthesizeSpeech(text, options) {
    // Implementation would call actual TTS API
    // For now, return mock result
    return {
      audioData: Buffer.from('mock audio data'),
      format: 'mp3',
      sampleRate: 24000,
      duration: text.length * 0.1 // Rough estimate
    };
  }

  calculateTokens(text) {
    return Math.ceil(text.length / 4);
  }

  calculateCost(text, result) {
    return text.length * (this.config.pricing?.costPerCharacter || 0.00030);
  }
}

// Language Model
export class LanguageModel extends BaseModel {
  async process(messages, options = {}) {
    await this.validateInput(messages);
    
    // Process messages through language model
    const result = await this.generateText(messages, options);
    
    await this.validateOutput(result);
    
    return {
      text: result.text,
      usage: result.usage,
      finishReason: result.finishReason,
      tokens: result.usage.totalTokens,
      cost: this.calculateCost(messages, result)
    };
  }

  async generateText(messages, options) {
    // Implementation would call actual language model API
    // For now, return mock result
    return {
      text: 'Mock language model response',
      usage: {
        promptTokens: 100,
        completionTokens: 50,
        totalTokens: 150
      },
      finishReason: 'stop'
    };
  }

  calculateCost(messages, result) {
    return result.usage.totalTokens * (this.config.pricing?.costPerToken || 0.00001);
  }
}

// Create global model manager instance
export const modelManager = new AIModelManager();
