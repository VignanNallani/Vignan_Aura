// Platform API Gateway - Centralized Access to AI Models and Services

import { modelManager, MODEL_TYPES } from './modelManager.js';
import crypto from 'crypto';
import pino from 'pino';

const logger = pino({
  level: process.env.LOG_LEVEL || 'info'
});

export const API_VERSIONS = {
  V1: 'v1',
  V2: 'v2'
};

export const REQUEST_TYPES = {
  TEXT_TO_SPEECH: 'tts',
  SPEECH_TO_TEXT: 'stt',
  LANGUAGE_MODEL: 'llm',
  VOICE_CLONING: 'clone',
  ANALYTICS: 'analytics',
  BATCH_PROCESSING: 'batch'
};

export class APIGateway {
  constructor() {
    this.endpoints = new Map();
    this.rateLimiters = new Map();
    this.apiKeys = new Map();
    this.requestQueue = new Map();
    this.webhooks = new Map();
    this.middleware = [];
    this.isInitialized = false;
    this.startTime = Date.now();
  }

  // Initialize the API Gateway
  async initialize() {
    if (this.isInitialized) return;
    
    logger.info('Initializing API Gateway...');
    
    // Initialize model manager
    await modelManager.initialize();
    
    // Load API keys and configurations
    await this.loadApiKeys();
    
    // Register default endpoints
    this.registerDefaultEndpoints();
    
    // Start background tasks
    this.startBackgroundTasks();
    
    this.isInitialized = true;
    logger.info('API Gateway initialized successfully');
  }

  // Load API keys from storage
  async loadApiKeys() {
    try {
      const keysPath = 'data/api_keys.json';
      const keysData = await import('fs').then(fs => fs.promises.readFile(keysPath, 'utf8'));
      const keys = JSON.parse(keysData);
      
      for (const [keyId, keyConfig] of Object.entries(keys)) {
        this.apiKeys.set(keyId, {
          ...keyConfig,
          createdAt: new Date(keyConfig.createdAt),
          lastUsed: keyConfig.lastUsed ? new Date(keyConfig.lastUsed) : null
        });
      }
      
      logger.info(`Loaded ${this.apiKeys.size} API keys`);
    } catch (error) {
      logger.warn('No existing API keys found, creating default');
      await this.createDefaultApiKeys();
    }
  }

  // Create default API keys
  async createDefaultApiKeys() {
    const defaultKeys = {
      'demo_key': {
        name: 'Demo API Key',
        permissions: ['read', 'tts', 'stt'],
        rateLimit: {
          requestsPerMinute: 60,
          tokensPerMinute: 10000
        },
        pricing: {
          model: 'pay_as_you_go',
          creditLimit: 10.00
        },
        isActive: true,
        createdAt: new Date().toISOString()
      },
      'premium_key': {
        name: 'Premium API Key',
        permissions: ['read', 'write', 'tts', 'stt', 'llm', 'clone'],
        rateLimit: {
          requestsPerMinute: 1000,
          tokensPerMinute: 100000
        },
        pricing: {
          model: 'subscription',
          creditLimit: 1000.00
        },
        isActive: true,
        createdAt: new Date().toISOString()
      }
    };
    
    for (const [keyId, keyConfig] of Object.entries(defaultKeys)) {
      this.apiKeys.set(keyId, keyConfig);
    }
    
    await this.saveApiKeys();
  }

  // Save API keys to storage
  async saveApiKeys() {
    const keysPath = 'data/api_keys.json';
    const keys = {};
    
    for (const [keyId, keyConfig] of this.apiKeys) {
      keys[keyId] = {
        ...keyConfig,
        createdAt: keyConfig.createdAt.toISOString(),
        lastUsed: keyConfig.lastUsed ? keyConfig.lastUsed.toISOString() : null
      };
    }
    
    await import('fs').then(fs => fs.promises.writeFile(keysPath, JSON.stringify(keys, null, 2)));
  }

  // Register default endpoints
  registerDefaultEndpoints() {
    // Text-to-Speech endpoint
    this.registerEndpoint('/v1/tts', {
      method: 'POST',
      type: REQUEST_TYPES.TEXT_TO_SPEECH,
      modelType: MODEL_TYPES.TEXT_TO_SPEECH,
      requiredAuth: true,
      rateLimit: 100,
      handler: this.handleTextToSpeech.bind(this)
    });

    // Speech-to-Text endpoint
    this.registerEndpoint('/v1/stt', {
      method: 'POST',
      type: REQUEST_TYPES.SPEECH_TO_TEXT,
      modelType: MODEL_TYPES.SPEECH_RECOGNITION,
      requiredAuth: true,
      rateLimit: 50,
      handler: this.handleSpeechToText.bind(this)
    });

    // Language Model endpoint
    this.registerEndpoint('/v1/llm', {
      method: 'POST',
      type: REQUEST_TYPES.LANGUAGE_MODEL,
      modelType: MODEL_TYPES.LANGUAGE_MODEL,
      requiredAuth: true,
      rateLimit: 200,
      handler: this.handleLanguageModel.bind(this)
    });

    // Model listing endpoint
    this.registerEndpoint('/v1/models', {
      method: 'GET',
      type: REQUEST_TYPES.ANALYTICS,
      requiredAuth: true,
      rateLimit: 1000,
      handler: this.handleModelListing.bind(this)
    });

    // Usage analytics endpoint
    this.registerEndpoint('/v1/analytics', {
      method: 'GET',
      type: REQUEST_TYPES.ANALYTICS,
      requiredAuth: true,
      rateLimit: 100,
      handler: this.handleAnalytics.bind(this)
    });

    // Batch processing endpoint
    this.registerEndpoint('/v1/batch', {
      method: 'POST',
      type: REQUEST_TYPES.BATCH_PROCESSING,
      requiredAuth: true,
      rateLimit: 10,
      handler: this.handleBatchProcessing.bind(this)
    });
  }

  // Register new endpoint
  registerEndpoint(path, config) {
    this.endpoints.set(path, {
      ...config,
      registeredAt: new Date().toISOString(),
      requestCount: 0,
      errorCount: 0,
      avgResponseTime: 0
    });
    
    logger.info(`Registered endpoint: ${path}`);
  }

  // Process API request
  async processRequest(path, method, headers, body, apiKey) {
    const startTime = performance.now();
    
    try {
      // Validate endpoint
      const endpoint = this.endpoints.get(path);
      if (!endpoint) {
        throw new Error(`Endpoint not found: ${path}`);
      }

      // Validate method
      if (endpoint.method !== method) {
        throw new Error(`Method ${method} not allowed for ${path}`);
      }

      // Validate API key
      const keyConfig = this.validateApiKey(apiKey);
      
      // Check permissions
      this.validatePermissions(keyConfig, endpoint.type);
      
      // Apply rate limiting
      await this.checkRateLimit(apiKey, endpoint);
      
      // Apply middleware
      await this.applyMiddleware(headers, body, endpoint);
      
      // Process request
      const result = await endpoint.handler(body, keyConfig, headers);
      
      const endTime = performance.now();
      const responseTime = endTime - startTime;
      
      // Update metrics
      this.updateEndpointMetrics(path, responseTime, null);
      this.updateApiKeyMetrics(apiKey, responseTime, null);
      
      return {
        success: true,
        data: result,
        metadata: {
          requestId: this.generateRequestId(),
          responseTime: Math.round(responseTime),
          timestamp: new Date().toISOString(),
          model: result.model || 'unknown'
        }
      };
      
    } catch (error) {
      const endTime = performance.now();
      const responseTime = endTime - startTime;
      
      // Update error metrics
      this.updateEndpointMetrics(path, responseTime, error);
      this.updateApiKeyMetrics(apiKey, responseTime, error);
      
      logger.error(`API request failed: ${path}`, error);
      
      throw error;
    }
  }

  // Validate API key
  validateApiKey(apiKey) {
    if (!apiKey) {
      throw new Error('API key is required');
    }
    
    const keyConfig = this.apiKeys.get(apiKey);
    if (!keyConfig) {
      throw new Error('Invalid API key');
    }
    
    if (!keyConfig.isActive) {
      throw new Error('API key is inactive');
    }
    
    return keyConfig;
  }

  // Validate permissions
  validatePermissions(keyConfig, requestType) {
    if (!keyConfig.permissions.includes(requestType)) {
      throw new Error(`Permission denied for request type: ${requestType}`);
    }
  }

  // Check rate limit
  async checkRateLimit(apiKey, endpoint) {
    const keyConfig = this.apiKeys.get(apiKey);
    const limit = keyConfig.rateLimit;
    
    // Get current usage
    const usage = this.getCurrentUsage(apiKey);
    
    // Check requests per minute
    if (usage.requestsPerMinute >= limit.requestsPerMinute) {
      throw new Error('Rate limit exceeded: too many requests per minute');
    }
    
    // Check tokens per minute (if applicable)
    if (limit.tokensPerMinute && usage.tokensPerMinute >= limit.tokensPerMinute) {
      throw new Error('Rate limit exceeded: too many tokens per minute');
    }
    
    // Update usage
    this.updateUsage(apiKey);
  }

  // Get current usage for API key
  getCurrentUsage(apiKey) {
    if (!this.requestQueue.has(apiKey)) {
      this.requestQueue.set(apiKey, {
        requestsPerMinute: 0,
        tokensPerMinute: 0,
        lastReset: Date.now()
      });
    }
    
    const usage = this.requestQueue.get(apiKey);
    const now = Date.now();
    
    // Reset counters if more than a minute has passed
    if (now - usage.lastReset > 60000) {
      usage.requestsPerMinute = 0;
      usage.tokensPerMinute = 0;
      usage.lastReset = now;
    }
    
    return usage;
  }

  // Update usage for API key
  updateUsage(apiKey, tokens = 0) {
    const usage = this.getCurrentUsage(apiKey);
    usage.requestsPerMinute++;
    usage.tokensPerMinute += tokens;
  }

  // Apply middleware
  async applyMiddleware(headers, body, endpoint) {
    for (const middleware of this.middleware) {
      await middleware(headers, body, endpoint);
    }
  }

  // Text-to-Speech handler
  async handleTextToSpeech(body, keyConfig, headers) {
    const { text, model, voice, options = {} } = body;
    
    if (!text) {
      throw new Error('Text is required for TTS');
    }
    
    // Select model (default to configured model)
    const modelId = model || 'elevenlabs-rachel';
    
    // Process through model manager
    const result = await modelManager.processRequest(modelId, text, {
      voice,
      ...options,
      apiKey: keyConfig
    });
    
    return {
      audioData: result.data.audioData.toString('base64'),
      format: result.data.format,
      sampleRate: result.data.sampleRate,
      duration: result.data.duration,
      model: modelId
    };
  }

  // Speech-to-Text handler
  async handleSpeechToText(body, keyConfig, headers) {
    const { audioData, model, options = {} } = body;
    
    if (!audioData) {
      throw new Error('Audio data is required for STT');
    }
    
    // Convert base64 to buffer
    const audioBuffer = Buffer.from(audioData, 'base64');
    
    // Select model
    const modelId = model || 'whisper-large';
    
    // Process through model manager
    const result = await modelManager.processRequest(modelId, audioBuffer, {
      ...options,
      apiKey: keyConfig
    });
    
    return {
      text: result.data.text,
      confidence: result.data.confidence,
      language: result.data.language,
      duration: result.data.duration,
      model: modelId
    };
  }

  // Language Model handler
  async handleLanguageModel(body, keyConfig, headers) {
    const { messages, model, options = {} } = body;
    
    if (!messages || !Array.isArray(messages)) {
      throw new Error('Messages array is required for LLM');
    }
    
    // Select model
    const modelId = model || 'gpt-4-turbo';
    
    // Process through model manager
    const result = await modelManager.processRequest(modelId, messages, {
      ...options,
      apiKey: keyConfig
    });
    
    return {
      text: result.data.text,
      usage: result.data.usage,
      finishReason: result.data.finishReason,
      model: modelId
    };
  }

  // Model listing handler
  async handleModelListing(body, keyConfig, headers) {
    const { type } = body;
    
    if (type) {
      return {
        models: modelManager.getModelsByType(type)
      };
    }
    
    return {
      models: modelManager.getRegistry()
    };
  }

  // Analytics handler
  async handleAnalytics(body, keyConfig, headers) {
    const { timeframe = '24h', model } = body;
    
    // Get platform stats
    const platformStats = modelManager.getPlatformStats();
    
    // Get usage metrics
    const usageMetrics = modelManager.getUsageMetrics();
    
    // Filter by model if specified
    if (model) {
      return {
        platform: platformStats,
        model: usageMetrics[model]
      };
    }
    
    return {
      platform: platformStats,
      usage: usageMetrics
    };
  }

  // Batch processing handler
  async handleBatchProcessing(body, keyConfig, headers) {
    const { requests, options = {} } = body;
    
    if (!requests || !Array.isArray(requests)) {
      throw new Error('Requests array is required for batch processing');
    }
    
    if (requests.length > 100) {
      throw new Error('Maximum 100 requests allowed per batch');
    }
    
    const results = [];
    
    // Process each request
    for (const request of requests) {
      try {
        const result = await this.processBatchRequest(request, keyConfig);
        results.push({
          success: true,
          data: result,
          index: request.index
        });
      } catch (error) {
        results.push({
          success: false,
          error: error.message,
          index: request.index
        });
      }
    }
    
    return {
      results,
      totalProcessed: results.length,
      successCount: results.filter(r => r.success).length,
      errorCount: results.filter(r => !r.success).length
    };
  }

  // Process individual batch request
  async processBatchRequest(request, keyConfig) {
    const { type, model, data, options = {} } = request;
    
    switch (type) {
      case REQUEST_TYPES.TEXT_TO_SPEECH:
        return await this.handleTextToSpeech({ text: data, model, options }, keyConfig, {});
      case REQUEST_TYPES.SPEECH_TO_TEXT:
        return await this.handleSpeechToText({ audioData: data, model, options }, keyConfig, {});
      case REQUEST_TYPES.LANGUAGE_MODEL:
        return await this.handleLanguageModel({ messages: data, model, options }, keyConfig, {});
      default:
        throw new Error(`Unsupported request type: ${type}`);
    }
  }

  // Update endpoint metrics
  updateEndpointMetrics(path, responseTime, error) {
    const endpoint = this.endpoints.get(path);
    if (!endpoint) return;
    
    endpoint.requestCount++;
    
    if (error) {
      endpoint.errorCount++;
    }
    
    // Update average response time
    endpoint.avgResponseTime = (endpoint.avgResponseTime * (endpoint.requestCount - 1) + responseTime) / endpoint.requestCount;
  }

  // Update API key metrics
  updateApiKeyMetrics(apiKey, responseTime, error) {
    const keyConfig = this.apiKeys.get(apiKey);
    if (!keyConfig) return;
    
    keyConfig.lastUsed = new Date();
    
    if (error) {
      keyConfig.errorCount = (keyConfig.errorCount || 0) + 1;
    }
  }

  // Generate request ID
  generateRequestId() {
    return `req_${crypto.randomUUID().slice(0, 8)}`;
  }

  // Add middleware
  addMiddleware(middleware) {
    this.middleware.push(middleware);
  }

  // Register webhook
  registerWebhook(event, url, apiKey) {
    if (!this.webhooks.has(event)) {
      this.webhooks.set(event, []);
    }
    
    this.webhooks.get(event).push({
      url,
      apiKey,
      createdAt: new Date().toISOString(),
      isActive: true
    });
    
    logger.info(`Registered webhook for event: ${event}`);
  }

  // Trigger webhook
  async triggerWebhook(event, data) {
    const webhooks = this.webhooks.get(event) || [];
    
    for (const webhook of webhooks) {
      if (webhook.isActive) {
        try {
          await fetch(webhook.url, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-API-Key': webhook.apiKey
            },
            body: JSON.stringify({
              event,
              data,
              timestamp: new Date().toISOString()
            })
          });
        } catch (error) {
          logger.error(`Webhook failed: ${webhook.url}`, error);
        }
      }
    }
  }

  // Start background tasks
  startBackgroundTasks() {
    // Save metrics every 5 minutes
    setInterval(() => {
      this.saveMetrics();
    }, 300000);
    
    // Clean up old usage data every hour
    setInterval(() => {
      this.cleanupUsageData();
    }, 3600000);
  }

  // Save metrics
  async saveMetrics() {
    try {
      const metricsPath = 'data/gateway_metrics.json';
      const metrics = {
        endpoints: Object.fromEntries(this.endpoints),
        apiKeys: Object.fromEntries(this.apiKeys),
        timestamp: new Date().toISOString()
      };
      
      await import('fs').then(fs => fs.promises.writeFile(metricsPath, JSON.stringify(metrics, null, 2)));
      logger.info('Gateway metrics saved successfully');
    } catch (error) {
      logger.error('Failed to save gateway metrics:', error);
    }
  }

  // Clean up old usage data
  cleanupUsageData() {
    const now = Date.now();
    const expiredKeys = [];
    
    for (const [apiKey, usage] of this.requestQueue) {
      if (now - usage.lastReset > 3600000) { // 1 hour
        expiredKeys.push(apiKey);
      }
    }
    
    expiredKeys.forEach(key => this.requestQueue.delete(key));
    
    if (expiredKeys.length > 0) {
      logger.info(`Cleaned up ${expiredKeys.length} expired usage records`);
    }
  }

  // Get gateway statistics
  getGatewayStats() {
    const totalRequests = Array.from(this.endpoints.values()).reduce((sum, e) => sum + e.requestCount, 0);
    const totalErrors = Array.from(this.endpoints.values()).reduce((sum, e) => sum + e.errorCount, 0);
    const avgResponseTime = Array.from(this.endpoints.values()).reduce((sum, e) => sum + e.avgResponseTime, 0) / this.endpoints.size;
    
    return {
      totalEndpoints: this.endpoints.size,
      totalApiKeys: this.apiKeys.size,
      totalRequests,
      totalErrors,
      avgResponseTime,
      uptime: Date.now() - this.startTime,
      activeWebhooks: Array.from(this.webhooks.values()).flat().filter(w => w.isActive).length,
      timestamp: new Date().toISOString()
    };
  }

  // Create new API key
  async createApiKey(config) {
    const keyId = `key_${crypto.randomUUID().slice(0, 8)}`;
    
    const keyConfig = {
      ...config,
      createdAt: new Date().toISOString(),
      lastUsed: null,
      errorCount: 0
    };
    
    this.apiKeys.set(keyId, keyConfig);
    await this.saveApiKeys();
    
    logger.info(`Created new API key: ${keyId}`);
    
    return keyId;
  }

  // Revoke API key
  async revokeApiKey(keyId) {
    const keyConfig = this.apiKeys.get(keyId);
    if (!keyConfig) {
      throw new Error(`API key not found: ${keyId}`);
    }
    
    keyConfig.isActive = false;
    keyConfig.revokedAt = new Date().toISOString();
    
    await this.saveApiKeys();
    
    logger.info(`Revoked API key: ${keyId}`);
  }

  // Shutdown gateway
  async shutdown() {
    logger.info('Shutting down API Gateway...');
    
    // Save all data
    await this.saveMetrics();
    await this.saveApiKeys();
    
    // Shutdown model manager
    await modelManager.shutdown();
    
    // Clear all data
    this.endpoints.clear();
    this.rateLimiters.clear();
    this.requestQueue.clear();
    this.webhooks.clear();
    
    this.isInitialized = false;
    
    logger.info('API Gateway shutdown complete');
  }
}

// Create global API gateway instance
export const apiGateway = new APIGateway();
