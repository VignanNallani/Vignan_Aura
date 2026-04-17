// Multi-tenant Architecture - Enterprise Platform for Multiple Organizations

import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import pino from 'pino';

const logger = pino({
  level: process.env.LOG_LEVEL || 'info'
});

export const TENANT_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  SUSPENDED: 'suspended',
  TRIAL: 'trial'
};

export const SUBSCRIPTION_PLANS = {
  FREE: 'free',
  STARTER: 'starter',
  PROFESSIONAL: 'professional',
  ENTERPRISE: 'enterprise',
  CUSTOM: 'custom'
};

export class MultiTenantManager {
  constructor() {
    this.tenants = new Map();
    this.tenantConfigs = new Map();
    this.tenantMetrics = new Map();
    this.tenantModels = new Map();
    this.tenantUsers = new Map();
    this.tenantWebhooks = new Map();
    this.tenantRateLimits = new Map();
    this.isInitialized = false;
    this.startTime = Date.now();
  }

  // Initialize multi-tenant system
  async initialize() {
    if (this.isInitialized) return;
    
    logger.info('Initializing Multi-tenant Architecture...');
    
    // Create tenant directories
    await this.ensureTenantDirectories();
    
    // Load existing tenants
    await this.loadTenants();
    
    // Initialize default tenants
    await this.initializeDefaultTenants();
    
    // Start background tasks
    this.startBackgroundTasks();
    
    this.isInitialized = true;
    logger.info('Multi-tenant Architecture initialized successfully');
  }

  // Ensure required directories exist
  async ensureTenantDirectories() {
    const directories = [
      'data/tenants',
      'data/tenants/configs',
      'data/tenants/metrics',
      'data/tenants/models',
      'data/tenants/users',
      'data/tenants/webhooks',
      'data/tenants/logs',
      'data/tenants/backups'
    ];
    
    for (const dir of directories) {
      try {
        await fs.mkdir(path.join(process.cwd(), dir), { recursive: true });
      } catch (error) {
        logger.error(`Failed to create directory ${dir}:`, error);
      }
    }
  }

  // Load existing tenants
  async loadTenants() {
    try {
      const tenantsPath = path.join(process.cwd(), 'data', 'tenants', 'tenants.json');
      const tenantsData = await fs.readFile(tenantsPath, 'utf8');
      const tenants = JSON.parse(tenantsData);
      
      for (const [tenantId, config] of Object.entries(tenants)) {
        this.tenants.set(tenantId, {
          ...config,
          createdAt: new Date(config.createdAt),
          lastActive: config.lastActive ? new Date(config.lastActive) : null
        });
      }
      
      logger.info(`Loaded ${this.tenants.size} tenants`);
    } catch (error) {
      logger.warn('No existing tenants found, creating default');
      await this.createDefaultTenants();
    }
  }

  // Create default tenants
  async createDefaultTenants() {
    const defaultTenants = {
      'demo': {
        name: 'Demo Organization',
        domain: 'demo.aura.ai',
        plan: SUBSCRIPTION_PLANS.FREE,
        status: TENANT_STATUS.ACTIVE,
        settings: {
          maxUsers: 5,
          maxModels: 3,
          maxRequestsPerMinute: 100,
          maxTokensPerMinute: 10000,
          customVoices: false,
          analytics: false,
          whiteLabeling: false,
          apiAccess: true,
          webhooks: false
        },
        billing: {
          monthlyCost: 0,
          usageBased: false,
          overageRate: 0.001
        },
        features: {
          basicTTS: true,
          basicSTT: true,
          basicLLM: true,
          voiceCloning: false,
          customModels: false,
          advancedAnalytics: false,
          prioritySupport: false
        }
      },
      'starter': {
        name: 'Starter Company',
        domain: 'starter.aura.ai',
        plan: SUBSCRIPTION_PLANS.STARTER,
        status: TENANT_STATUS.ACTIVE,
        settings: {
          maxUsers: 25,
          maxModels: 10,
          maxRequestsPerMinute: 500,
          maxTokensPerMinute: 50000,
          customVoices: false,
          analytics: true,
          whiteLabeling: false,
          apiAccess: true,
          webhooks: true
        },
        billing: {
          monthlyCost: 99,
          usageBased: true,
          overageRate: 0.0008
        },
        features: {
          basicTTS: true,
          basicSTT: true,
          basicLLM: true,
          voiceCloning: false,
          customModels: false,
          advancedAnalytics: true,
          prioritySupport: false
        }
      },
      'enterprise': {
        name: 'Enterprise Corp',
        domain: 'enterprise.aura.ai',
        plan: SUBSCRIPTION_PLANS.ENTERPRISE,
        status: TENANT_STATUS.ACTIVE,
        settings: {
          maxUsers: 1000,
          maxModels: 100,
          maxRequestsPerMinute: 10000,
          maxTokensPerMinute: 1000000,
          customVoices: true,
          analytics: true,
          whiteLabeling: true,
          apiAccess: true,
          webhooks: true
        },
        billing: {
          monthlyCost: 9999,
          usageBased: true,
          overageRate: 0.0005
        },
        features: {
          basicTTS: true,
          basicSTT: true,
          basicLLM: true,
          voiceCloning: true,
          customModels: true,
          advancedAnalytics: true,
          prioritySupport: true
        }
      }
    };
    
    for (const [tenantId, config] of Object.entries(defaultTenants)) {
      this.tenants.set(tenantId, {
        ...config,
        id: tenantId,
        createdAt: new Date().toISOString(),
        lastActive: new Date().toISOString(),
        usageCount: 0,
        errorCount: 0
      });
    }
    
    await this.saveTenants();
  }

  // Initialize default tenants
  async initializeDefaultTenants() {
    for (const [tenantId, config] of this.tenants) {
      await this.initializeTenant(tenantId);
    }
  }

  // Initialize individual tenant
  async initializeTenant(tenantId) {
    const config = this.tenants.get(tenantId);
    if (!config) {
      throw new Error(`Tenant ${tenantId} not found`);
    }
    
    logger.info(`Initializing tenant: ${tenantId}`);
    
    // Create tenant-specific directories
    await this.createTenantDirectories(tenantId);
    
    // Initialize tenant metrics
    this.tenantMetrics.set(tenantId, {
      totalRequests: 0,
      totalTokens: 0,
      totalCost: 0,
      errors: 0,
      avgResponseTime: 0,
      lastUpdated: new Date().toISOString(),
      dailyUsage: {},
      monthlyUsage: {}
    });
    
    // Initialize tenant models
    this.tenantModels.set(tenantId, new Set());
    
    // Initialize tenant users
    this.tenantUsers.set(tenantId, new Map());
    
    // Initialize tenant webhooks
    this.tenantWebhooks.set(tenantId, new Map());
    
    // Initialize tenant rate limits
    this.tenantRateLimits.set(tenantId, {
      requestsPerMinute: 0,
      tokensPerMinute: 0,
      lastReset: Date.now()
    });
    
    logger.info(`Tenant ${tenantId} initialized successfully`);
  }

  // Create tenant-specific directories
  async createTenantDirectories(tenantId) {
    const directories = [
      `data/tenants/configs/${tenantId}`,
      `data/tenants/metrics/${tenantId}`,
      `data/tenants/models/${tenantId}`,
      `data/tenants/users/${tenantId}`,
      `data/tenants/webhooks/${tenantId}`,
      `data/tenants/logs/${tenantId}`,
      `data/tenants/backups/${tenantId}`
    ];
    
    for (const dir of directories) {
      try {
        await fs.mkdir(path.join(process.cwd(), dir), { recursive: true });
      } catch (error) {
        logger.error(`Failed to create tenant directory ${dir}:`, error);
      }
    }
  }

  // Create new tenant
  async createTenant(config) {
    const tenantId = config.id || this.generateTenantId();
    
    // Validate configuration
    this.validateTenantConfig(config);
    
    // Add tenant
    this.tenants.set(tenantId, {
      ...config,
      id: tenantId,
      status: TENANT_STATUS.TRIAL,
      createdAt: new Date().toISOString(),
      lastActive: new Date().toISOString(),
      usageCount: 0,
      errorCount: 0
    });
    
    // Initialize tenant
    await this.initializeTenant(tenantId);
    
    // Save tenants
    await this.saveTenants();
    
    logger.info(`Created new tenant: ${tenantId}`);
    
    return tenantId;
  }

  // Generate unique tenant ID
  generateTenantId() {
    return `tenant_${crypto.randomUUID().slice(0, 8)}`;
  }

  // Validate tenant configuration
  validateTenantConfig(config) {
    const requiredFields = ['name', 'domain', 'plan'];
    
    for (const field of requiredFields) {
      if (!config[field]) {
        throw new Error(`Missing required field: ${field}`);
      }
    }
    
    if (!Object.values(SUBSCRIPTION_PLANS).includes(config.plan)) {
      throw new Error(`Invalid subscription plan: ${config.plan}`);
    }
    
    // Check domain uniqueness
    for (const [existingId, existingConfig] of this.tenants) {
      if (existingConfig.domain === config.domain) {
        throw new Error(`Domain ${config.domain} is already in use`);
      }
    }
  }

  // Get tenant by ID or domain
  getTenant(identifier) {
    // Try by ID first
    let tenant = this.tenants.get(identifier);
    
    // If not found, try by domain
    if (!tenant) {
      for (const [id, config] of this.tenants) {
        if (config.domain === identifier) {
          tenant = config;
          break;
        }
      }
    }
    
    if (!tenant) {
      throw new Error(`Tenant not found: ${identifier}`);
    }
    
    return tenant;
  }

  // Update tenant configuration
  async updateTenant(tenantId, updates) {
    const tenant = this.tenants.get(tenantId);
    if (!tenant) {
      throw new Error(`Tenant not found: ${tenantId}`);
    }
    
    // Validate updates
    if (updates.plan && !Object.values(SUBSCRIPTION_PLANS).includes(updates.plan)) {
      throw new Error(`Invalid subscription plan: ${updates.plan}`);
    }
    
    // Update tenant
    Object.assign(tenant, updates);
    tenant.lastActive = new Date().toISOString();
    
    // Save tenants
    await this.saveTenants();
    
    logger.info(`Updated tenant: ${tenantId}`);
  }

  // Delete tenant
  async deleteTenant(tenantId) {
    const tenant = this.tenants.get(tenantId);
    if (!tenant) {
      throw new Error(`Tenant not found: ${tenantId}`);
    }
    
    // Remove tenant data
    this.tenants.delete(tenantId);
    this.tenantMetrics.delete(tenantId);
    this.tenantModels.delete(tenantId);
    this.tenantUsers.delete(tenantId);
    this.tenantWebhooks.delete(tenantId);
    this.tenantRateLimits.delete(tenantId);
    
    // Archive tenant data
    await this.archiveTenantData(tenantId);
    
    // Save tenants
    await this.saveTenants();
    
    logger.info(`Deleted tenant: ${tenantId}`);
  }

  // Archive tenant data
  async archiveTenantData(tenantId) {
    const archivePath = path.join(process.cwd(), 'data', 'tenants', 'backups', `${tenantId}_${Date.now()}.json`);
    
    const archiveData = {
      tenant: this.tenants.get(tenantId),
      metrics: this.tenantMetrics.get(tenantId),
      models: Array.from(this.tenantModels.get(tenantId) || []),
      users: Object.fromEntries(this.tenantUsers.get(tenantId) || []),
      webhooks: Object.fromEntries(this.tenantWebhooks.get(tenantId) || []),
      archivedAt: new Date().toISOString()
    };
    
    await fs.writeFile(archivePath, JSON.stringify(archiveData, null, 2));
  }

  // Add user to tenant
  async addTenantUser(tenantId, userConfig) {
    const tenant = this.getTenant(tenantId);
    const users = this.tenantUsers.get(tenantId);
    
    // Check user limit
    if (users.size >= tenant.settings.maxUsers) {
      throw new Error(`User limit exceeded for tenant ${tenantId}`);
    }
    
    const userId = userConfig.id || this.generateUserId();
    
    users.set(userId, {
      ...userConfig,
      id: userId,
      tenantId,
      createdAt: new Date().toISOString(),
      lastActive: new Date().toISOString(),
      isActive: true
    });
    
    await this.saveTenantUsers(tenantId);
    
    logger.info(`Added user ${userId} to tenant ${tenantId}`);
    
    return userId;
  }

  // Generate unique user ID
  generateUserId() {
    return `user_${crypto.randomUUID().slice(0, 8)}`;
  }

  // Remove user from tenant
  async removeTenantUser(tenantId, userId) {
    const users = this.tenantUsers.get(tenantId);
    if (!users) {
      throw new Error(`Tenant not found: ${tenantId}`);
    }
    
    users.delete(userId);
    await this.saveTenantUsers(tenantId);
    
    logger.info(`Removed user ${userId} from tenant ${tenantId}`);
  }

  // Check tenant rate limits
  async checkTenantRateLimit(tenantId, requestType, tokens = 0) {
    const tenant = this.getTenant(tenantId);
    const rateLimits = this.tenantRateLimits.get(tenantId);
    
    const now = Date.now();
    
    // Reset counters if more than a minute has passed
    if (now - rateLimits.lastReset > 60000) {
      rateLimits.requestsPerMinute = 0;
      rateLimits.tokensPerMinute = 0;
      rateLimits.lastReset = now;
    }
    
    // Check limits
    if (rateLimits.requestsPerMinute >= tenant.settings.maxRequestsPerMinute) {
      throw new Error(`Rate limit exceeded: too many requests per minute for tenant ${tenantId}`);
    }
    
    if (rateLimits.tokensPerMinute + tokens > tenant.settings.maxTokensPerMinute) {
      throw new Error(`Rate limit exceeded: too many tokens per minute for tenant ${tenantId}`);
    }
    
    // Update counters
    rateLimits.requestsPerMinute++;
    rateLimits.tokensPerMinute += tokens;
  }

  // Update tenant metrics
  updateTenantMetrics(tenantId, responseTime, tokens, cost, error = null) {
    const metrics = this.tenantMetrics.get(tenantId);
    if (!metrics) return;
    
    metrics.totalRequests++;
    metrics.totalTokens += tokens;
    metrics.totalCost += cost;
    metrics.lastUpdated = new Date().toISOString();
    
    if (error) {
      metrics.errors++;
    }
    
    // Update average response time
    metrics.avgResponseTime = (metrics.avgResponseTime * (metrics.totalRequests - 1) + responseTime) / metrics.totalRequests;
    
    // Update daily usage
    const today = new Date().toISOString().split('T')[0];
    if (!metrics.dailyUsage[today]) {
      metrics.dailyUsage[today] = { requests: 0, tokens: 0, cost: 0 };
    }
    metrics.dailyUsage[today].requests++;
    metrics.dailyUsage[today].tokens += tokens;
    metrics.dailyUsage[today].cost += cost;
    
    // Update monthly usage
    const thisMonth = new Date().toISOString().slice(0, 7);
    if (!metrics.monthlyUsage[thisMonth]) {
      metrics.monthlyUsage[thisMonth] = { requests: 0, tokens: 0, cost: 0 };
    }
    metrics.monthlyUsage[thisMonth].requests++;
    metrics.monthlyUsage[thisMonth].tokens += tokens;
    metrics.monthlyUsage[thisMonth].cost += cost;
  }

  // Get tenant metrics
  getTenantMetrics(tenantId) {
    const metrics = this.tenantMetrics.get(tenantId);
    if (!metrics) {
      throw new Error(`Tenant metrics not found: ${tenantId}`);
    }
    
    return metrics;
  }

  // Get all tenants
  getAllTenants() {
    const tenants = [];
    
    for (const [tenantId, config] of this.tenants) {
      const metrics = this.tenantMetrics.get(tenantId);
      const users = this.tenantUsers.get(tenantId);
      
      tenants.push({
        id: tenantId,
        name: config.name,
        domain: config.domain,
        plan: config.plan,
        status: config.status,
        createdAt: config.createdAt,
        lastActive: config.lastActive,
        userCount: users ? users.size : 0,
        metrics: metrics || null
      });
    }
    
    return tenants;
  }

  // Get platform statistics
  getPlatformStats() {
    const totalTenants = this.tenants.size;
    const activeTenants = Array.from(this.tenants.values()).filter(t => t.status === TENANT_STATUS.ACTIVE).length;
    const totalUsers = Array.from(this.tenantUsers.values()).reduce((sum, users) => sum + users.size, 0);
    const totalRequests = Array.from(this.tenantMetrics.values()).reduce((sum, m) => sum + m.totalRequests, 0);
    const totalTokens = Array.from(this.tenantMetrics.values()).reduce((sum, m) => sum + m.totalTokens, 0);
    const totalRevenue = Array.from(this.tenantMetrics.values()).reduce((sum, m) => sum + m.totalCost, 0);
    
    return {
      totalTenants,
      activeTenants,
      totalUsers,
      totalRequests,
      totalTokens,
      totalRevenue,
      uptime: Date.now() - this.startTime,
      timestamp: new Date().toISOString()
    };
  }

  // Save tenants to disk
  async saveTenants() {
    const tenantsPath = path.join(process.cwd(), 'data', 'tenants', 'tenants.json');
    const tenants = {};
    
    for (const [tenantId, config] of this.tenants) {
      tenants[tenantId] = {
        ...config,
        createdAt: config.createdAt.toISOString(),
        lastActive: config.lastActive ? config.lastActive.toISOString() : null
      };
    }
    
    await fs.writeFile(tenantsPath, JSON.stringify(tenants, null, 2));
  }

  // Save tenant users to disk
  async saveTenantUsers(tenantId) {
    const usersPath = path.join(process.cwd(), 'data', 'tenants', 'users', `${tenantId}.json`);
    const users = this.tenantUsers.get(tenantId);
    
    if (users) {
      const usersData = {};
      for (const [userId, config] of users) {
        usersData[userId] = {
          ...config,
          createdAt: config.createdAt.toISOString(),
          lastActive: config.lastActive.toISOString()
        };
      }
      
      await fs.writeFile(usersPath, JSON.stringify(usersData, null, 2));
    }
  }

  // Save tenant metrics to disk
  async saveTenantMetrics(tenantId) {
    const metricsPath = path.join(process.cwd(), 'data', 'tenants', 'metrics', `${tenantId}.json`);
    const metrics = this.tenantMetrics.get(tenantId);
    
    if (metrics) {
      await fs.writeFile(metricsPath, JSON.stringify(metrics, null, 2));
    }
  }

  // Start background tasks
  startBackgroundTasks() {
    // Save metrics every 5 minutes
    setInterval(() => {
      this.saveAllMetrics();
    }, 300000);
    
    // Clean up old data every hour
    setInterval(() => {
      this.cleanupOldData();
    }, 3600000);
    
    // Billing cycle every day
    setInterval(() => {
      this.processBillingCycle();
    }, 86400000);
  }

  // Save all metrics
  async saveAllMetrics() {
    for (const tenantId of this.tenants.keys()) {
      await this.saveTenantMetrics(tenantId);
    }
    
    logger.info('All tenant metrics saved successfully');
  }

  // Clean up old data
  cleanupOldData() {
    const cutoffDate = new Date();
    cutoffDate.setMonth(cutoffDate.getMonth() - 12); // Keep 12 months of data
    
    for (const [tenantId, metrics] of this.tenantMetrics) {
      // Clean up old daily usage
      for (const date in metrics.dailyUsage) {
        if (new Date(date) < cutoffDate) {
          delete metrics.dailyUsage[date];
        }
      }
      
      // Clean up old monthly usage
      for (const month in metrics.monthlyUsage) {
        if (new Date(month) < cutoffDate) {
          delete metrics.monthlyUsage[month];
        }
      }
    }
    
    logger.info('Old tenant data cleaned up successfully');
  }

  // Process billing cycle
  async processBillingCycle() {
    for (const [tenantId, tenant] of this.tenants) {
      if (tenant.status === TENANT_STATUS.ACTIVE) {
        const metrics = this.tenantMetrics.get(tenantId);
        if (metrics) {
          const thisMonth = new Date().toISOString().slice(0, 7);
          const monthlyUsage = metrics.monthlyUsage[thisMonth] || { requests: 0, tokens: 0, cost: 0 };
          
          // Calculate billing
          const baseCost = tenant.billing.monthlyCost;
          const usageCost = monthlyUsage.cost;
          const totalCost = baseCost + usageCost;
          
          // Update tenant billing
          tenant.billing.lastBillingDate = new Date().toISOString();
          tenant.billing.lastBillingAmount = totalCost;
          
          // Trigger webhook if configured
          await this.triggerBillingWebhook(tenantId, totalCost, monthlyUsage);
        }
      }
    }
    
    logger.info('Billing cycle processed successfully');
  }

  // Trigger billing webhook
  async triggerBillingWebhook(tenantId, amount, usage) {
    const webhooks = this.tenantWebhooks.get(tenantId);
    if (!webhooks) return;
    
    const billingWebhook = webhooks.get('billing');
    if (billingWebhook && billingWebhook.isActive) {
      try {
        await fetch(billingWebhook.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Tenant-ID': tenantId
          },
          body: JSON.stringify({
            event: 'billing',
            amount,
            usage,
            timestamp: new Date().toISOString()
          })
        });
      } catch (error) {
        logger.error(`Billing webhook failed for tenant ${tenantId}:`, error);
      }
    }
  }

  // Upgrade tenant plan
  async upgradeTenantPlan(tenantId, newPlan) {
    const tenant = this.getTenant(tenantId);
    
    if (!Object.values(SUBSCRIPTION_PLANS).includes(newPlan)) {
      throw new Error(`Invalid subscription plan: ${newPlan}`);
    }
    
    // Update tenant plan
    tenant.plan = newPlan;
    tenant.lastActive = new Date().toISOString();
    
    // Update settings based on new plan
    this.updateTenantSettingsForPlan(tenant, newPlan);
    
    // Save tenants
    await this.saveTenants();
    
    logger.info(`Upgraded tenant ${tenantId} to ${newPlan} plan`);
  }

  // Update tenant settings for plan
  updateTenantSettingsForPlan(tenant, plan) {
    const planConfigs = {
      [SUBSCRIPTION_PLANS.FREE]: {
        maxUsers: 5,
        maxModels: 3,
        maxRequestsPerMinute: 100,
        maxTokensPerMinute: 10000,
        customVoices: false,
        analytics: false,
        whiteLabeling: false,
        apiAccess: true,
        webhooks: false
      },
      [SUBSCRIPTION_PLANS.STARTER]: {
        maxUsers: 25,
        maxModels: 10,
        maxRequestsPerMinute: 500,
        maxTokensPerMinute: 50000,
        customVoices: false,
        analytics: true,
        whiteLabeling: false,
        apiAccess: true,
        webhooks: true
      },
      [SUBSCRIPTION_PLANS.PROFESSIONAL]: {
        maxUsers: 100,
        maxModels: 50,
        maxRequestsPerMinute: 2000,
        maxTokensPerMinute: 200000,
        customVoices: true,
        analytics: true,
        whiteLabeling: false,
        apiAccess: true,
        webhooks: true
      },
      [SUBSCRIPTION_PLANS.ENTERPRISE]: {
        maxUsers: 1000,
        maxModels: 100,
        maxRequestsPerMinute: 10000,
        maxTokensPerMinute: 1000000,
        customVoices: true,
        analytics: true,
        whiteLabeling: true,
        apiAccess: true,
        webhooks: true
      }
    };
    
    tenant.settings = { ...tenant.settings, ...planConfigs[plan] };
  }

  // Shutdown multi-tenant system
  async shutdown() {
    logger.info('Shutting down Multi-tenant Architecture...');
    
    // Save all data
    await this.saveAllMetrics();
    await this.saveTenants();
    
    // Clear all data
    this.tenants.clear();
    this.tenantConfigs.clear();
    this.tenantMetrics.clear();
    this.tenantModels.clear();
    this.tenantUsers.clear();
    this.tenantWebhooks.clear();
    this.tenantRateLimits.clear();
    
    this.isInitialized = false;
    
    logger.info('Multi-tenant Architecture shutdown complete');
  }
}

// Create global multi-tenant manager instance
export const multiTenantManager = new MultiTenantManager();
