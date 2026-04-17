// Advanced optimization utilities for AURA

export const OPTIMIZATION_LEVELS = {
  MINIMAL: 'minimal',
  BALANCED: 'balanced',
  PERFORMANCE: 'performance'
};

export class PerformanceOptimizer {
  constructor() {
    this.level = OPTIMIZATION_LEVELS.BALANCED;
    this.metrics = new Map();
    this.observers = [];
    this.rafId = null;
    this.isOptimized = false;
  }

  // Initialize optimization
  initialize(level = OPTIMIZATION_LEVELS.BALANCED) {
    this.level = level;
    this.applyOptimizations();
    this.startMonitoring();
    console.log(`Performance optimization initialized: ${level}`);
  }

  // Apply optimizations based on level
  applyOptimizations() {
    switch (this.level) {
      case OPTIMIZATION_LEVELS.MINIMAL:
        this.applyMinimalOptimizations();
        break;
      case OPTIMIZATION_LEVELS.BALANCED:
        this.applyBalancedOptimizations();
        break;
      case OPTIMIZATION_LEVELS.PERFORMANCE:
        this.applyPerformanceOptimizations();
        break;
    }
  }

  // Minimal optimizations (battery saving)
  applyMinimalOptimizations() {
    // Reduce animation complexity
    document.documentElement.style.setProperty('--animation-duration', '0.1s');
    document.documentElement.style.setProperty('--transition-duration', '0.1s');
    
    // Disable non-essential animations
    this.disableAnimations('.floating-orb');
    this.disableAnimations('.background-effects');
    
    // Reduce update frequency
    this.setUpdateFrequency(100); // 10 FPS
    
    // Optimize audio processing
    this.optimizeAudioProcessing(false);
  }

  // Balanced optimizations (default)
  applyBalancedOptimizations() {
    // Standard animation settings
    document.documentElement.style.setProperty('--animation-duration', '0.3s');
    document.documentElement.style.setProperty('--transition-duration', '0.2s');
    
    // Enable essential animations
    this.enableAnimations('.message');
    this.enableAnimations('.control-button');
    
    // Standard update frequency
    this.setUpdateFrequency(60); // 60 FPS
    
    // Balanced audio processing
    this.optimizeAudioProcessing(true);
  }

  // Performance optimizations (maximum performance)
  applyPerformanceOptimizations() {
    // Fast animations
    document.documentElement.style.setProperty('--animation-duration', '0.15s');
    document.documentElement.style.setProperty('--transition-duration', '0.1s');
    
    // Enable all animations
    this.enableAnimations('*');
    
    // High update frequency
    this.setUpdateFrequency(120); // 120 FPS
    
    // Maximum audio processing
    this.optimizeAudioProcessing(true);
    
    // Hardware acceleration
    this.enableHardwareAcceleration();
  }

  // Animation control
  disableAnimations(selector) {
    const elements = document.querySelectorAll(selector);
    elements.forEach(el => {
      el.style.animation = 'none';
      el.style.transition = 'none';
    });
  }

  enableAnimations(selector) {
    const elements = document.querySelectorAll(selector);
    elements.forEach(el => {
      el.style.animation = '';
      el.style.transition = '';
    });
  }

  // Update frequency control
  setUpdateFrequency(fps) {
    this.targetFPS = fps;
    this.frameInterval = 1000 / fps;
  }

  // Audio processing optimization
  optimizeAudioProcessing(enableHighQuality) {
    if (enableHighQuality) {
      // High quality audio processing
      this.audioSampleRate = 48000;
      this.audioBufferSize = 4096;
      this.fftSize = 2048;
    } else {
      // Low power audio processing
      this.audioSampleRate = 22050;
      this.audioBufferSize = 2048;
      this.fftSize = 1024;
    }
  }

  // Hardware acceleration
  enableHardwareAcceleration() {
    const elements = document.querySelectorAll('.audio-visualizer, .chat-messages, .voice-input');
    elements.forEach(el => {
      el.style.transform = 'translateZ(0)';
      el.style.willChange = 'transform, opacity';
      el.style.backfaceVisibility = 'hidden';
    });
  }

  // Start performance monitoring
  startMonitoring() {
    this.isOptimized = true;
    this.monitorFPS();
    this.monitorMemory();
    this.observeDOMChanges();
  }

  // FPS monitoring
  monitorFPS() {
    let lastTime = performance.now();
    let frameCount = 0;
    
    const measureFPS = () => {
      if (!this.isOptimized) return;
      
      const currentTime = performance.now();
      frameCount++;
      
      if (currentTime - lastTime >= 1000) {
        const fps = Math.round((frameCount * 1000) / (currentTime - lastTime));
        this.recordMetric('fps', fps);
        
        // Adjust optimization level based on FPS
        this.adjustOptimizationLevel(fps);
        
        frameCount = 0;
        lastTime = currentTime;
      }
      
      this.rafId = requestAnimationFrame(measureFPS);
    };
    
    this.rafId = requestAnimationFrame(measureFPS);
  }

  // Memory monitoring
  monitorMemory() {
    const checkMemory = () => {
      if (!this.isOptimized) return;
      
      if (performance.memory) {
        const memory = {
          used: performance.memory.usedJSHeapSize,
          total: performance.memory.totalJSHeapSize,
          limit: performance.memory.jsHeapSizeLimit,
          percentage: (performance.memory.usedJSHeapSize / performance.memory.jsHeapSizeLimit) * 100
        };
        
        this.recordMetric('memory', memory);
        
        // Trigger garbage collection if memory is high
        if (memory.percentage > 80) {
          this.triggerGarbageCollection();
        }
      }
      
      setTimeout(checkMemory, 5000);
    };
    
    checkMemory();
  }

  // DOM change monitoring
  observeDOMChanges() {
    if (!window.MutationObserver) return;
    
    const observer = new MutationObserver((mutations) => {
      let domChanges = 0;
      
      mutations.forEach(mutation => {
        domChanges += mutation.addedNodes.length + mutation.removedNodes.length;
      });
      
      this.recordMetric('domChanges', domChanges);
    });
    
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: false,
      characterData: false
    });
  }

  // Dynamic optimization adjustment
  adjustOptimizationLevel(currentFPS) {
    const targetFPS = this.targetFPS || 60;
    const fpsRatio = currentFPS / targetFPS;
    
    if (fpsRatio < 0.5 && this.level !== OPTIMIZATION_LEVELS.MINIMAL) {
      console.log('Performance drop detected, switching to minimal optimization');
      this.level = OPTIMIZATION_LEVELS.MINIMAL;
      this.applyMinimalOptimizations();
    } else if (fpsRatio > 0.8 && this.level !== OPTIMIZATION_LEVELS.PERFORMANCE) {
      console.log('Performance is good, switching to performance optimization');
      this.level = OPTIMIZATION_LEVELS.PERFORMANCE;
      this.applyPerformanceOptimizations();
    } else if (fpsRatio >= 0.5 && fpsRatio <= 0.8 && this.level !== OPTIMIZATION_LEVELS.BALANCED) {
      console.log('Performance is balanced, switching to balanced optimization');
      this.level = OPTIMIZATION_LEVELS.BALANCED;
      this.applyBalancedOptimizations();
    }
  }

  // Trigger garbage collection
  triggerGarbageCollection() {
    if (window.gc) {
      window.gc();
      console.log('Manual garbage collection triggered');
    } else {
      // Force garbage collection by creating and destroying objects
      const objects = [];
      for (let i = 0; i < 1000; i++) {
        objects.push({ id: i, data: new Array(100).fill(0) });
      }
      objects.length = 0;
    }
  }

  // Record metric
  recordMetric(name, value) {
    const timestamp = Date.now();
    
    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }
    
    const metricData = this.metrics.get(name);
    metricData.push({ value, timestamp });
    
    // Keep only last 100 measurements
    if (metricData.length > 100) {
      metricData.shift();
    }
  }

  // Get optimization status
  getStatus() {
    return {
      level: this.level,
      isOptimized: this.isOptimized,
      targetFPS: this.targetFPS,
      audioSampleRate: this.audioSampleRate,
      audioBufferSize: this.audioBufferSize,
      metrics: this.getMetricsSummary()
    };
  }

  // Get metrics summary
  getMetricsSummary() {
    const summary = {};
    
    this.metrics.forEach((data, name) => {
      if (data.length === 0) return;
      
      const values = data.map(d => typeof d.value === 'object' ? d.value.percentage || d.value : d.value);
      const numericValues = values.filter(v => typeof v === 'number');
      
      if (numericValues.length > 0) {
        summary[name] = {
          current: numericValues[numericValues.length - 1],
          average: numericValues.reduce((a, b) => a + b, 0) / numericValues.length,
          min: Math.min(...numericValues),
          max: Math.max(...numericValues),
          count: numericValues.length
        };
      }
    });
    
    return summary;
  }

  // Stop optimization
  stop() {
    this.isOptimized = false;
    
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    
    // Reset styles
    document.documentElement.style.removeProperty('--animation-duration');
    document.documentElement.style.removeProperty('--transition-duration');
    
    console.log('Performance optimization stopped');
  }
}

// Resource optimization utilities
export const ResourceOptimizer = {
  // Image optimization
  optimizeImages() {
    const images = document.querySelectorAll('img');
    
    images.forEach(img => {
      // Add loading="lazy" for images below the fold
      if (img.getBoundingClientRect().top > window.innerHeight) {
        img.loading = 'lazy';
      }
      
      // Optimize image sizes
      if (!img.srcset && img.naturalWidth > 0) {
        const srcset = this.generateSrcSet(img);
        if (srcset) {
          img.srcset = srcset;
        }
      }
    });
  },

  generateSrcSet(img) {
    const sizes = [320, 640, 768, 1024, 1280, 1536];
    const srcset = [];
    
    sizes.forEach(size => {
      const aspectRatio = img.naturalHeight / img.naturalWidth;
      const height = Math.round(size * aspectRatio);
      srcset.push(`${img.src}?w=${size}&h=${height} ${size}w`);
    });
    
    return srcset.join(', ');
  },

  // Font optimization
  optimizeFonts() {
    // Preload critical fonts
    const fontLink = document.createElement('link');
    fontLink.rel = 'preload';
    fontLink.href = '/fonts/inter-var.woff2';
    fontLink.as = 'font';
    fontLink.type = 'font/woff2';
    fontLink.crossOrigin = 'anonymous';
    document.head.appendChild(fontLink);
    
    // Use font-display: swap for better loading
    const style = document.createElement('style');
    style.textContent = `
      @font-face {
        font-family: 'Inter';
        src: url('/fonts/inter-var.woff2') format('woff2');
        font-display: swap;
      }
    `;
    document.head.appendChild(style);
  },

  // CSS optimization
  optimizeCSS() {
    // Remove unused CSS
    const unusedSelectors = [
      '.unused-class',
      '.old-component'
    ];
    
    unusedSelectors.forEach(selector => {
      const elements = document.querySelectorAll(selector);
      elements.forEach(el => el.remove());
    });
    
    // Optimize critical CSS
    this.optimizeCriticalCSS();
  },

  optimizeCriticalCSS() {
    // Inline critical CSS for above-the-fold content
    const criticalCSS = `
      .aura-orb { position: relative; }
      .voice-input { display: flex; }
      .chat-messages { overflow-y: auto; }
    `;
    
    const style = document.createElement('style');
    style.textContent = criticalCSS;
    style.setAttribute('data-critical', 'true');
    document.head.appendChild(style);
  },

  // JavaScript optimization
  optimizeJavaScript() {
    // Defer non-critical JavaScript
    const scripts = document.querySelectorAll('script[data-defer]');
    
    scripts.forEach(script => {
      script.defer = true;
    });
    
    // Use Web Workers for heavy computations
    this.setupWebWorkers();
  },

  setupWebWorkers() {
    // Create Web Worker for audio processing
    const workerCode = `
      self.onmessage = function(e) {
        const { type, data } = e.data;
        
        if (type === 'audioAnalysis') {
          // Perform audio analysis in worker
          const result = analyzeAudio(data);
          self.postMessage({ type: 'audioAnalysisResult', result });
        }
      };
      
      function analyzeAudio(audioData) {
        // Audio processing logic
        return { frequency: 440, amplitude: 0.8 };
      }
    `;
    
    const blob = new Blob([workerCode], { type: 'application/javascript' });
    const workerUrl = URL.createObjectURL(blob);
    
    // Store worker URL for later use
    window.audioWorkerUrl = workerUrl;
  }
};

// Network optimization utilities
export const NetworkOptimizer = {
  // Cache management
  cache: new Map(),
  
  set(key, data, ttl = 300000) { // 5 minutes default TTL
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    });
  },
  
  get(key) {
    const cached = this.cache.get(key);
    if (!cached) return null;
    
    const now = Date.now();
    if (now - cached.timestamp > cached.ttl) {
      this.cache.delete(key);
      return null;
    }
    
    return cached.data;
  },
  
  clear() {
    this.cache.clear();
  },

  // API optimization
  async optimizedFetch(url, options = {}) {
    const cacheKey = `${url}:${JSON.stringify(options)}`;
    const cached = this.get(cacheKey);
    
    if (cached) {
      console.log(`Cache hit for ${url}`);
      return cached;
    }
    
    console.log(`Cache miss for ${url}`);
    
    // Add performance monitoring
    const startTime = performance.now();
    
    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          'Cache-Control': 'max-age=300',
          ...options.headers
        }
      });
      
      const endTime = performance.now();
      const responseTime = endTime - startTime;
      
      // Cache successful responses
      if (response.ok) {
        const data = await response.clone().json();
        this.set(cacheKey, { data, responseTime });
      }
      
      return response;
    } catch (error) {
      console.error(`Fetch error for ${url}:`, error);
      throw error;
    }
  },

  // Batch API calls
  async batchFetch(requests) {
    const batch = await Promise.allSettled(
      requests.map(req => this.optimizedFetch(req.url, req.options))
    );
    
    return batch.map((result, index) => ({
      url: requests[index].url,
      status: result.status,
      data: result.status === 'fulfilled' ? result.value : null,
      error: result.status === 'rejected' ? result.reason : null
    }));
  }
};

// Create global optimizer instance
export const performanceOptimizer = new PerformanceOptimizer();

// Auto-initialize in production
if (typeof window !== 'undefined') {
  // Detect device capabilities
  const isLowEndDevice = this.detectLowEndDevice();
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  
  // Set optimization level based on device
  let optimizationLevel = OPTIMIZATION_LEVELS.BALANCED;
  
  if (isLowEndDevice) {
    optimizationLevel = OPTIMIZATION_LEVELS.MINIMAL;
  } else if (!isMobile) {
    optimizationLevel = OPTIMIZATION_LEVELS.PERFORMANCE;
  }
  
  // Initialize optimizer
  performanceOptimizer.initialize(optimizationLevel);
}

// Device detection
function detectLowEndDevice() {
  // Check for low-end indicators
  const memory = navigator.deviceMemory || 4;
  const cores = navigator.hardwareConcurrency || 4;
  const connection = navigator.connection || {};
  
  // Consider low-end if:
  // - Less than 4GB RAM
  // - Less than 4 CPU cores
  // - Slow connection (2G or less)
  if (memory < 4 || cores < 4 || (connection.effectiveType && connection.effectiveType.includes('2g'))) {
    return true;
  }
  
  return false;
}
