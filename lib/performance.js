// Performance monitoring and optimization utilities

export const PERFORMANCE_METRICS = {
  FPS: 'fps',
  MEMORY_USAGE: 'memoryUsage',
  RENDER_TIME: 'renderTime',
  AUDIO_LATENCY: 'audioLatency',
  API_RESPONSE_TIME: 'apiResponseTime',
  ANIMATION_FRAME_TIME: 'animationFrameTime',
  
  INTERACTION_DELAY: 'interactionDelay',
  SPEECH_RECOGNITION_ACCURACY: 'speechAccuracy',
  TTS_PLAYBACK_QUALITY: 'ttsQuality',
  
  CPU_USAGE: 'cpuUsage',
  NETWORK_LATENCY: 'networkLatency',
  ERROR_RATE: 'errorRate'
};

export class PerformanceMonitor {
  constructor() {
    this.metrics = new Map();
    this.observers = [];
    this.isMonitoring = false;
    this.frameCount = 0;
    this.lastFrameTime = performance.now();
    this.fps = 60;
  }

  // Start monitoring
  start() {
    if (this.isMonitoring) return;
    
    this.isMonitoring = true;
    this.startFPSMonitoring();
    this.startMemoryMonitoring();
    this.startInteractionMonitoring();
    console.log('Performance monitoring started');
  }

  // Stop monitoring
  stop() {
    if (!this.isMonitoring) return;
    
    this.isMonitoring = false;
    this.stopFPSMonitoring();
    this.stopMemoryMonitoring();
    console.log('Performance monitoring stopped');
  }

  // FPS Monitoring
  startFPSMonitoring() {
    const measureFPS = () => {
      if (!this.isMonitoring) return;
      
      const currentTime = performance.now();
      const deltaTime = currentTime - this.lastFrameTime;
      
      this.frameCount++;
      
      if (deltaTime >= 1000) {
        this.fps = Math.round((this.frameCount * 1000) / deltaTime);
        this.recordMetric(PERFORMANCE_METRICS.FPS, this.fps);
        
        this.frameCount = 0;
        this.lastFrameTime = currentTime;
      }
      
      requestAnimationFrame(measureFPS);
    };
    
    requestAnimationFrame(measureFPS);
  }

  stopFPSMonitoring() {
    // Will be stopped by the monitoring flag check
  }

  // Memory Monitoring
  startMemoryMonitoring() {
    const measureMemory = () => {
      if (!this.isMonitoring) return;
      
      if (performance.memory) {
        const memory = {
          used: Math.round(performance.memory.usedJSHeapSize / 1048576), // MB
          total: Math.round(performance.memory.totalJSHeapSize / 1048576), // MB
          limit: Math.round(performance.memory.jsHeapSizeLimit / 1048576), // MB
          percentage: Math.round((performance.memory.usedJSHeapSize / performance.memory.jsHeapSizeLimit) * 100)
        };
        
        this.recordMetric(PERFORMANCE_METRICS.MEMORY_USAGE, memory);
      }
      
      setTimeout(measureMemory, 5000); // Check every 5 seconds
    };
    
    measureMemory();
  }

  stopMemoryMonitoring() {
    // Will be stopped by the monitoring flag check
  }

  // Interaction Monitoring
  startInteractionMonitoring() {
    this.interactionStartTime = performance.now();
    
    const measureInteraction = (event) => {
      if (!this.isMonitoring) return;
      
      const interactionDelay = performance.now() - this.interactionStartTime;
      this.recordMetric(PERFORMANCE_METRICS.INTERACTION_DELAY, interactionDelay);
      this.interactionStartTime = performance.now();
    };
    
    document.addEventListener('click', measureInteraction, { passive: true });
    document.addEventListener('keydown', measureInteraction, { passive: true });
    document.addEventListener('touchstart', measureInteraction, { passive: true });
  }

  // API Response Time Monitoring
  measureAPICall(apiName, startTime) {
    const endTime = performance.now();
    const responseTime = endTime - startTime;
    
    this.recordMetric(`${apiName}_${PERFORMANCE_METRICS.API_RESPONSE_TIME}`, responseTime);
    
    return responseTime;
  }

  // Audio Latency Monitoring
  measureAudioLatency(startTime) {
    const endTime = performance.now();
    const latency = endTime - startTime;
    
    this.recordMetric(PERFORMANCE_METRICS.AUDIO_LATENCY, latency);
    
    return latency;
  }

  // Render Time Monitoring
  measureRenderTime(renderFunction, componentName) {
    const startTime = performance.now();
    
    const result = renderFunction();
    
    const endTime = performance.now();
    const renderTime = endTime - startTime;
    
    this.recordMetric(`${componentName}_${PERFORMANCE_METRICS.RENDER_TIME}`, renderTime);
    
    return result;
  }

  // Record metric
  recordMetric(name, value) {
    const timestamp = Date.now();
    
    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }
    
    const metricData = this.metrics.get(name);
    metricData.push({ value, timestamp });
    
    // Keep only last 100 measurements to prevent memory bloat
    if (metricData.length > 100) {
      metricData.shift();
    }
    
    // Notify observers
    this.notifyObservers(name, value);
  }

  // Observer pattern for metric updates
  subscribe(observer) {
    this.observers.push(observer);
  }

  unsubscribe(observer) {
    const index = this.observers.indexOf(observer);
    if (index > -1) {
      this.observers.splice(index, 1);
    }
  }

  notifyObservers(metricName, value) {
    this.observers.forEach(observer => {
      observer(metricName, value);
    });
  }

  // Get metrics summary
  getMetricsSummary() {
    const summary = {};
    
    this.metrics.forEach((data, name) => {
      if (data.length === 0) return;
      
      const values = data.map(d => d.value);
      const numericValues = values.filter(v => typeof v === 'number');
      
      if (numericValues.length > 0) {
        summary[name] = {
          current: numericValues[numericValues.length - 1],
          average: numericValues.reduce((a, b) => a + b, 0) / numericValues.length,
          min: Math.min(...numericValues),
          max: Math.max(...numericValues),
          count: numericValues.length,
          trend: this.calculateTrend(numericValues)
        };
      }
    });
    
    return summary;
  }

  // Calculate trend
  calculateTrend(values) {
    if (values.length < 2) return 'stable';
    
    const recent = values.slice(-10);
    const older = values.slice(-20, -10);
    
    if (older.length === 0) return 'stable';
    
    const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
    const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;
    
    const change = ((recentAvg - olderAvg) / olderAvg) * 100;
    
    if (change > 10) return 'increasing';
    if (change < -10) return 'decreasing';
    return 'stable';
  }

  // Generate performance report
  generateReport() {
    const summary = this.getMetricsSummary();
    
    return {
      timestamp: new Date().toISOString(),
      metrics: summary,
      recommendations: this.generateRecommendations(summary),
      score: this.calculatePerformanceScore(summary)
    };
  }

  // Generate performance recommendations
  generateRecommendations(summary) {
    const recommendations = [];
    
    // FPS recommendations
    if (summary.fps && summary.fps.average < 30) {
      recommendations.push({
        category: 'Performance',
        severity: 'high',
        message: 'Low FPS detected. Consider reducing animation complexity or enabling reduced motion.',
        action: 'Reduce animations or optimize rendering'
      });
    }
    
    // Memory recommendations
    if (summary.memoryUsage && summary.memoryUsage.current && summary.memoryUsage.current.percentage > 80) {
      recommendations.push({
        category: 'Memory',
        severity: 'medium',
        message: 'High memory usage detected. Consider optimizing data structures.',
        action: 'Optimize memory usage'
      });
    }
    
    // Interaction delay recommendations
    if (summary.interactionDelay && summary.interactionDelay.average > 100) {
      recommendations.push({
        category: 'Responsiveness',
        severity: 'medium',
        message: 'High interaction delay detected. Consider optimizing event handlers.',
        action: 'Optimize interaction handling'
      });
    }
    
    // API response time recommendations
    Object.keys(summary).forEach(key => {
      if (key.includes('apiResponseTime')) {
        const apiData = summary[key];
        if (apiData.average > 2000) {
          recommendations.push({
            category: 'API',
            severity: 'high',
            message: `Slow API response time for ${key.split('_')[0]}. Average: ${apiData.average}ms`,
            action: 'Optimize API calls or implement caching'
          });
        }
      }
    });
    
    return recommendations;
  }

  // Calculate overall performance score
  calculatePerformanceScore(summary) {
    let score = 100;
    
    // FPS score (40% weight)
    if (summary.fps && summary.fps.average) {
      const fpsScore = Math.min(100, (summary.fps.average / 60) * 100);
      score = (score * 0.6) + (fpsScore * 0.4);
    }
    
    // Memory score (20% weight)
    if (summary.memoryUsage && summary.memoryUsage.current) {
      const memoryScore = Math.max(0, 100 - summary.memoryUsage.current.percentage);
      score = (score * 0.8) + (memoryScore * 0.2);
    }
    
    // Interaction score (20% weight)
    if (summary.interactionDelay && summary.interactionDelay.average) {
      const interactionScore = Math.max(0, 100 - (summary.interactionDelay.average / 100) * 50);
      score = (score * 0.8) + (interactionScore * 0.2);
    }
    
    return Math.round(score);
  }

  // Clear metrics
  clearMetrics() {
    this.metrics.clear();
    console.log('Performance metrics cleared');
  }
}

// Create global performance monitor instance
export const performanceMonitor = new PerformanceMonitor();

// Performance optimization utilities
export const PerformanceUtils = {
  // Debounce function for performance
  debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  },

  // Throttle function for performance
  throttle(func, limit) {
    let inThrottle;
    return function executedFunction(...args) {
      if (!inThrottle) {
        func.apply(this, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  },

  // Memoization cache
  memoize(func) {
    const cache = new Map();
    return function(...args) {
      const key = JSON.stringify(args);
      if (cache.has(key)) {
        return cache.get(key);
      }
      const result = func.apply(this, args);
      cache.set(key, result);
      return result;
    };
  },

  // Virtual scrolling utility
  virtualize(items, itemHeight, containerHeight) {
    const visibleCount = Math.ceil(containerHeight / itemHeight) + 1;
    const startIndex = Math.floor(this.scrollTop / itemHeight);
    const endIndex = Math.min(startIndex + visibleCount, items.length);
    
    return {
      items: items.slice(startIndex, endIndex),
      startIndex,
      endIndex,
      totalHeight: items.length * itemHeight
    };
  },

  // Lazy loading utility
  lazyLoad(element, callback, rootMargin = '0px') {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          callback(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin });
    
    observer.observe(element);
    return observer;
  },

  // Resource optimization
  optimizeImages() {
    const images = document.querySelectorAll('img');
    images.forEach(img => {
      if (!img.complete) {
        img.loading = 'lazy';
      }
    });
  },

  // Animation performance optimization
  optimizeAnimations() {
    // Reduce motion if user prefers it
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.documentElement.style.setProperty('--animation-duration', '0.01ms');
      document.documentElement.classList.add('reduced-motion');
    }
  }
};
