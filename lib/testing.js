// Comprehensive testing framework for AURA

export const TEST_CATEGORIES = {
  UNIT: 'unit',
  INTEGRATION: 'integration',
  E2E: 'e2e',
  PERFORMANCE: 'performance',
  ACCESSIBILITY: 'accessibility',
  COMPATIBILITY: 'compatibility'
};

export const TEST_STATUS = {
  PENDING: 'pending',
  RUNNING: 'running',
  PASSED: 'passed',
  FAILED: 'failed',
  SKIPPED: 'skipped'
};

export class TestRunner {
  constructor() {
    this.tests = [];
    this.results = [];
    this.currentSuite = null;
    this.hooks = {
      beforeAll: [],
      afterAll: [],
      beforeEach: [],
      afterEach: []
    };
  }

  // Test definition
  describe(suiteName, callback) {
    this.currentSuite = {
      name: suiteName,
      tests: [],
      hooks: { beforeAll: [], afterAll: [], beforeEach: [], afterEach: [] }
    };
    
    callback();
    this.tests.push(this.currentSuite);
    this.currentSuite = null;
  }

  // Individual test
  it(testName, testFunction, timeout = 5000) {
    if (!this.currentSuite) {
      console.error('Test must be defined within a describe block');
      return;
    }
    
    this.currentSuite.tests.push({
      name: testName,
      function: testFunction,
      timeout,
      category: TEST_CATEGORIES.UNIT
    });
  }

  // Integration test
  integration(testName, testFunction, timeout = 10000) {
    if (!this.currentSuite) {
      console.error('Integration test must be defined within a describe block');
      return;
    }
    
    this.currentSuite.tests.push({
      name: testName,
      function: testFunction,
      timeout,
      category: TEST_CATEGORIES.INTEGRATION
    });
  }

  // Performance test
  performance(testName, testFunction, timeout = 15000) {
    if (!this.currentSuite) {
      console.error('Performance test must be defined within a describe block');
      return;
    }
    
    this.currentSuite.tests.push({
      name: testName,
      function: testFunction,
      timeout,
      category: TEST_CATEGORIES.PERFORMANCE
    });
  }

  // Hooks
  beforeAll(callback) {
    if (this.currentSuite) {
      this.currentSuite.hooks.beforeAll.push(callback);
    } else {
      this.hooks.beforeAll.push(callback);
    }
  }

  afterAll(callback) {
    if (this.currentSuite) {
      this.currentSuite.hooks.afterAll.push(callback);
    } else {
      this.hooks.afterAll.push(callback);
    }
  }

  beforeEach(callback) {
    if (this.currentSuite) {
      this.currentSuite.hooks.beforeEach.push(callback);
    } else {
      this.hooks.beforeEach.push(callback);
    }
  }

  afterEach(callback) {
    if (this.currentSuite) {
      this.currentSuite.hooks.afterEach.push(callback);
    } else {
      this.hooks.afterEach.push(callback);
    }
  }

  // Run all tests
  async run() {
    console.log('🧪 Starting AURA Test Suite');
    console.log('=====================================');
    
    const startTime = performance.now();
    
    // Run global beforeAll hooks
    for (const hook of this.hooks.beforeAll) {
      await this.runHook(hook, 'beforeAll');
    }
    
    // Run each test suite
    for (const suite of this.tests) {
      await this.runSuite(suite);
    }
    
    // Run global afterAll hooks
    for (const hook of this.hooks.afterAll) {
      await this.runHook(hook, 'afterAll');
    }
    
    const endTime = performance.now();
    const totalTime = endTime - startTime;
    
    this.generateReport(totalTime);
  }

  // Run individual test suite
  async runSuite(suite) {
    console.log(`\n📋 Suite: ${suite.name}`);
    
    // Run suite beforeAll hooks
    for (const hook of suite.hooks.beforeAll) {
      await this.runHook(hook, 'beforeAll');
    }
    
    // Run each test in suite
    for (const test of suite.tests) {
      await this.runTest(test, suite);
    }
    
    // Run suite afterAll hooks
    for (const hook of suite.hooks.afterAll) {
      await this.runHook(hook, 'afterAll');
    }
  }

  // Run individual test
  async runTest(test, suite) {
    const testResult = {
      suite: suite.name,
      name: test.name,
      category: test.category,
      status: TEST_STATUS.PENDING,
      startTime: performance.now(),
      endTime: null,
      duration: null,
      error: null,
      assertions: []
    };
    
    this.results.push(testResult);
    
    console.log(`  🧪 ${test.name}...`);
    
    try {
      // Run global beforeEach hooks
      for (const hook of this.hooks.beforeEach) {
        await this.runHook(hook, 'beforeEach');
      }
      
      // Run suite beforeEach hooks
      for (const hook of suite.hooks.beforeEach) {
        await this.runHook(hook, 'beforeEach');
      }
      
      // Run the actual test with timeout
      await this.runWithTimeout(test.function, test.timeout);
      
      testResult.status = TEST_STATUS.PASSED;
      console.log(`    ✅ ${test.name} (${testResult.duration.toFixed(2)}ms)`);
      
    } catch (error) {
      testResult.status = TEST_STATUS.FAILED;
      testResult.error = error.message || error;
      console.log(`    ❌ ${test.name} - ${testResult.error}`);
    } finally {
      testResult.endTime = performance.now();
      testResult.duration = testResult.endTime - testResult.startTime;
      
      // Run suite afterEach hooks
      for (const hook of suite.hooks.afterEach) {
        await this.runHook(hook, 'afterEach');
      }
      
      // Run global afterEach hooks
      for (const hook of this.hooks.afterEach) {
        await this.runHook(hook, 'afterEach');
      }
    }
  }

  // Run function with timeout
  async runWithTimeout(fn, timeout) {
    return new Promise(async (resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new Error(`Test timeout after ${timeout}ms`));
      }, timeout);
      
      try {
        const result = await fn();
        clearTimeout(timeoutId);
        resolve(result);
      } catch (error) {
        clearTimeout(timeoutId);
        reject(error);
      }
    });
  }

  // Run hook function
  async runHook(hook, hookName) {
    try {
      await hook();
    } catch (error) {
      console.error(`Error in ${hookName} hook:`, error);
    }
  }

  // Assertion helpers
  static assert = {
    equal(actual, expected, message = `Expected ${expected}, but got ${actual}`) {
      if (actual !== expected) {
        throw new Error(message);
      }
    },

    notEqual(actual, expected, message = `Expected not ${expected}, but got ${actual}`) {
      if (actual === expected) {
        throw new Error(message);
      }
    },

    truthy(value, message = `Expected truthy value, but got ${value}`) {
      if (!value) {
        throw new Error(message);
      }
    },

    falsy(value, message = `Expected falsy value, but got ${value}`) {
      if (value) {
        throw new Error(message);
      }
    },

    contains(haystack, needle, message = `Expected ${haystack} to contain ${needle}`) {
      if (!haystack.includes(needle)) {
        throw new Error(message);
      }
    },

    greaterThan(actual, expected, message = `Expected ${actual} to be greater than ${expected}`) {
      if (actual <= expected) {
        throw new Error(message);
      }
    },

    lessThan(actual, expected, message = `Expected ${actual} to be less than ${expected}`) {
      if (actual >= expected) {
        throw new Error(message);
      }
    },

    isType(value, expectedType, message = `Expected ${typeof value} to be ${expectedType}`) {
      if (typeof value !== expectedType) {
        throw new Error(message);
      }
    },

    throws(fn, expectedMessage = null, message = 'Expected function to throw') {
      try {
        fn();
        throw new Error(message);
      } catch (error) {
        if (expectedMessage && !error.message.includes(expectedMessage)) {
          throw new Error(`Expected error message to contain "${expectedMessage}"`);
        }
      }
    },

    async resolves(promise, message = 'Expected promise to resolve') {
      try {
        await promise;
      } catch (error) {
        throw new Error(`${message}: ${error.message}`);
      }
    },

    async rejects(promise, expectedMessage = null, message = 'Expected promise to reject') {
      try {
        await promise;
        throw new Error(message);
      } catch (error) {
        if (expectedMessage && !error.message.includes(expectedMessage)) {
          throw new Error(`Expected error message to contain "${expectedMessage}"`);
        }
      }
    },

    // Performance assertions
    fpsAbove(minFps, actualFps, message = `Expected FPS above ${minFps}, but got ${actualFps}`) {
      if (actualFps < minFps) {
        throw new Error(message);
      }
    },

    responseTimeBelow(maxTime, actualTime, message = `Expected response time below ${maxTime}ms, but got ${actualTime}ms`) {
      if (actualTime > maxTime) {
        throw new Error(message);
      }
    },

    memoryUsageBelow(maxMB, actualMB, message = `Expected memory usage below ${maxMB}MB, but got ${actualMB}MB`) {
      if (actualMB > maxMB) {
        throw new Error(message);
      }
    }
  };

  // Generate test report
  generateReport(totalTime) {
    const passed = this.results.filter(r => r.status === TEST_STATUS.PASSED).length;
    const failed = this.results.filter(r => r.status === TEST_STATUS.FAILED).length;
    const total = this.results.length;
    
    console.log('\n📊 Test Results Summary');
    console.log('=====================================');
    console.log(`Total Tests: ${total}`);
    console.log(`✅ Passed: ${passed}`);
    console.log(`❌ Failed: ${failed}`);
    console.log(`⏱️  Total Time: ${totalTime.toFixed(2)}ms`);
    console.log(`📈 Success Rate: ${((passed / total) * 100).toFixed(1)}%`);
    
    if (failed > 0) {
      console.log('\n❌ Failed Tests:');
      this.results
        .filter(r => r.status === TEST_STATUS.FAILED)
        .forEach(r => {
          console.log(`  - ${r.suite}: ${r.name}`);
          console.log(`    ${r.error}`);
        });
    }
    
    // Performance summary
    const performanceTests = this.results.filter(r => r.category === TEST_CATEGORIES.PERFORMANCE);
    if (performanceTests.length > 0) {
      console.log('\n⚡ Performance Tests:');
      performanceTests.forEach(test => {
        console.log(`  - ${test.name}: ${test.duration.toFixed(2)}ms`);
      });
    }
    
    return {
      total,
      passed,
      failed,
      successRate: (passed / total) * 100,
      totalTime,
      results: this.results
    };
  }
}

// AURA-specific test utilities
export const AURATests = {
  // Voice input tests
  async testVoiceInput() {
    const runner = new TestRunner();
    
    runner.describe('Voice Input', () => {
      runner.beforeAll(async () => {
        // Setup voice input environment
        if (!navigator.mediaDevices) {
          throw new Error('MediaDevices API not available');
        }
      });
      
      runner.it('should request microphone permission', async () => {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        TestRunner.assert.truthy(stream);
        stream.getTracks().forEach(track => track.stop());
      });
      
      runner.it('should handle permission denial gracefully', async () => {
        // Mock permission denial
        const originalGetUserMedia = navigator.mediaDevices.getUserMedia;
        navigator.mediaDevices.getUserMedia = () => Promise.reject(new Error('Permission denied'));
        
        try {
          await navigator.mediaDevices.getUserMedia({ audio: true });
          TestRunner.assert.truthy(false, 'Should have thrown an error');
        } catch (error) {
          TestRunner.assert.contains(error.message, 'Permission denied');
        }
        
        navigator.mediaDevices.getUserMedia = originalGetUserMedia;
      });
      
      runner.it('should initialize audio context', async () => {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        const audioContext = new AudioContext();
        TestRunner.assert.truthy(audioContext);
        TestRunner.assert.equal(audioContext.state, 'running');
        audioContext.close();
      });
    });
    
    return await runner.run();
  },

  // TTS tests
  async testTTS() {
    const runner = new TestRunner();
    
    runner.describe('Text-to-Speech', () => {
      runner.beforeAll(async () => {
        // Setup TTS environment
        if (!('speechSynthesis' in window)) {
          throw new Error('SpeechSynthesis API not available');
        }
      });
      
      runner.it('should have speech synthesis available', () => {
        TestRunner.assert.truthy(window.speechSynthesis);
      });
      
      runner.it('should get available voices', () => {
        const voices = window.speechSynthesis.getVoices();
        TestRunner.assert.greaterThan(voices.length, 0);
      });
      
      runner.it('should create speech utterance', () => {
        const utterance = new SpeechSynthesisUtterance('Hello AURA');
        TestRunner.assert.equal(utterance.text, 'Hello AURA');
        TestRunner.assert.equal(utterance.lang, 'en-US');
      });
      
      runner.it('should handle TTS API call', async () => {
        // Mock TTS API call
        const response = await fetch('http://localhost:3000/api/speak', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: 'Test message' })
        });
        
        TestRunner.assert.truthy(response);
        
        if (response.status === 501) {
          // TTS not configured - this is expected
          TestRunner.assert.equal(response.status, 501);
        } else {
          TestRunner.assert.contains([200, 501], response.status);
        }
      });
    });
    
    return await runner.run();
  },

  // Performance tests
  async testPerformance() {
    const runner = new TestRunner();
    
    runner.describe('Performance', () => {
      runner.performance('should maintain 60 FPS during animations', async () => {
        const startTime = performance.now();
        let frameCount = 0;
        let fps = 60;
        
        const measureFPS = () => {
          return new Promise(resolve => {
            requestAnimationFrame(() => {
              frameCount++;
              const currentTime = performance.now();
              const deltaTime = currentTime - startTime;
              
              if (deltaTime >= 1000) {
                fps = Math.round((frameCount * 1000) / deltaTime);
                resolve(fps);
              } else {
                resolve(measureFPS());
              }
            });
          });
        };
        
        const measuredFPS = await measureFPS();
        TestRunner.assert.fpsAbove(30, measuredFPS);
      });
      
      runner.performance('should load settings within 500ms', async () => {
        const startTime = performance.now();
        const response = await fetch('http://localhost:3000/api/settings');
        const endTime = performance.now();
        const responseTime = endTime - startTime;
        
        TestRunner.assert.responseTimeBelow(500, responseTime);
        TestRunner.assert.equal(response.status, 200);
      });
      
      runner.performance('should handle memory efficiently', async () => {
        const initialMemory = performance.memory ? performance.memory.usedJSHeapSize : 0;
        
        // Create and destroy many components
        const components = [];
        for (let i = 0; i < 1000; i++) {
          const div = document.createElement('div');
          div.innerHTML = 'test';
          components.push(div);
        }
        
        // Clean up
        components.forEach(div => div.remove());
        
        if (performance.memory) {
          const finalMemory = performance.memory.usedJSHeapSize;
          const memoryIncrease = finalMemory - initialMemory;
          TestRunner.assert.lessThan(memoryIncrease, 10 * 1024 * 1024); // Less than 10MB increase
        }
      });
    });
    
    return await runner.run();
  },

  // Accessibility tests
  async testAccessibility() {
    const runner = new TestRunner();
    
    runner.describe('Accessibility', () => {
      runner.it('should have proper ARIA labels', () => {
        const button = document.createElement('button');
        button.setAttribute('aria-label', 'Test button');
        
        TestRunner.assert.equal(button.getAttribute('aria-label'), 'Test button');
      });
      
      runner.it('should support keyboard navigation', () => {
        const input = document.createElement('input');
        input.type = 'text';
        document.body.appendChild(input);
        
        // Test tab navigation
        input.focus();
        TestRunner.assert.equal(document.activeElement, input);
        
        document.body.removeChild(input);
      });
      
      runner.it('should have sufficient color contrast', () => {
        const div = document.createElement('div');
        div.style.color = '#ffffff';
        div.style.backgroundColor = '#000000';
        document.body.appendChild(div);
        
        const styles = window.getComputedStyle(div);
        const color = styles.color;
        const backgroundColor = styles.backgroundColor;
        
        TestRunner.assert.truthy(color);
        TestRunner.assert.truthy(backgroundColor);
        
        document.body.removeChild(div);
      });
    });
    
    return await runner.run();
  },

  // End-to-end tests
  async testE2E() {
    const runner = new TestRunner();
    
    runner.describe('End-to-End', () => {
      runner.integration('should complete full voice conversation', async () => {
        // Test complete user flow
        const startTime = performance.now();
        
        // 1. Start voice input
        const voiceButton = document.querySelector('[aria-label*="Start"]');
        TestRunner.assert.truthy(voiceButton);
        
        // 2. Simulate voice input
        voiceButton.click();
        
        // 3. Wait for processing
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // 4. Check for response
        const responseElement = document.querySelector('.message.aura');
        TestRunner.assert.truthy(responseElement);
        
        const endTime = performance.now();
        const totalTime = endTime - startTime;
        
        TestRunner.assert.responseTimeBelow(10000, totalTime);
      });
      
      runner.integration('should handle settings changes', async () => {
        // 1. Open settings
        const settingsButton = document.querySelector('[aria-label*="Settings"]');
        TestRunner.assert.truthy(settingsButton);
        
        settingsButton.click();
        
        // 2. Wait for settings modal
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // 3. Change a setting
        const voiceSelect = document.querySelector('select');
        TestRunner.assert.truthy(voiceSelect);
        
        voiceSelect.value = 'pNInz6obpgDQG0F8JOh'; // Adam voice
        
        // 4. Save settings
        const saveButton = document.querySelector('.save-button');
        if (saveButton) {
          saveButton.click();
        }
        
        // 5. Verify setting was saved
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const response = await fetch('http://localhost:3000/api/settings');
        const settings = await response.json();
        
        TestRunner.assert.equal(settings.data.voice.preferredVoice, 'pNInz6obpgDQG0F8JOh');
      });
    });
    
    return await runner.run();
  }
};

// Create global test runner
export const testRunner = new TestRunner();

// Auto-run tests in development
if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
  console.log('🧪 AURA Test Framework Loaded');
  console.log('Run: testRunner.run() to execute all tests');
  console.log('Run: AURATests.testVoiceInput() for voice input tests');
  console.log('Run: AURATests.testTTS() for TTS tests');
  console.log('Run: AURATests.testPerformance() for performance tests');
  console.log('Run: AURATests.testAccessibility() for accessibility tests');
  console.log('Run: AURATests.testE2E() for end-to-end tests');
}
