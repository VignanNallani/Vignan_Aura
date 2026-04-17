import { testRunner, AURATests } from './lib/testing.js';
import { performanceMonitor } from './lib/performance.js';
import { performanceOptimizer } from './lib/optimization.js';

class TestSuiteRunner {
  constructor() {
    this.results = [];
    this.startTime = null;
    this.endTime = null;
  }

  async runAllTests() {
    console.log('🧪 AURA Test Suite Runner');
    console.log('=====================================');
    console.log('Starting comprehensive test suite...\n');
    
    this.startTime = performance.now();
    
    try {
      // Initialize performance monitoring
      performanceMonitor.start();
      
      // Run all test categories
      const results = await Promise.allSettled([
        this.runUnitTests(),
        this.runIntegrationTests(),
        this.runPerformanceTests(),
        this.runAccessibilityTests(),
        this.runE2ETests()
      ]);
      
      // Stop performance monitoring
      performanceMonitor.stop();
      
      // Generate comprehensive report
      this.generateComprehensiveReport(results);
      
      this.endTime = performance.now();
      
    } catch (error) {
      console.error('❌ Test suite failed:', error);
      process.exit(1);
    }
  }

  async runUnitTests() {
    console.log('📋 Running Unit Tests...');
    
    testRunner.describe('Core Components', () => {
      testRunner.it('should initialize performance monitor', () => {
        testRunner.assert.truthy(performanceMonitor);
        testRunner.assert.equal(typeof performanceMonitor.start, 'function');
      });
      
      testRunner.it('should initialize performance optimizer', () => {
        testRunner.assert.truthy(performanceOptimizer);
        testRunner.assert.equal(typeof performanceOptimizer.initialize, 'function');
      });
      
      testRunner.it('should have test runner available', () => {
        testRunner.assert.truthy(testRunner);
        testRunner.assert.equal(typeof testRunner.run, 'function');
      });
    });
    
    testRunner.describe('Settings System', () => {
      testRunner.it('should have default settings', async () => {
        const response = await fetch('http://localhost:3000/api/settings');
        const data = await response.json();
        
        testRunner.assert.equal(response.status, 200);
        testRunner.assert.truthy(data.success);
        testRunner.assert.truthy(data.data);
        testRunner.assert.truthy(data.data.voice);
        testRunner.assert.truthy(data.data.transcription);
      });
    });
    
    return await testRunner.run();
  }

  async runIntegrationTests() {
    console.log('🔗 Running Integration Tests...');
    
    testRunner.describe('API Integration', () => {
      testRunner.integration('should connect to chat endpoint', async () => {
        const response = await fetch('http://localhost:3000/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: 'Hello AURA' })
        });
        
        testRunner.assert.contains([200, 500], response.status);
        
        if (response.status === 200) {
          const data = await response.json();
          testRunner.assert.truthy(data.success);
          testRunner.assert.truthy(data.data);
        }
      });
      
      testRunner.integration('should handle TTS endpoint', async () => {
        const response = await fetch('http://localhost:3000/api/speak', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: 'Test message' })
        });
        
        testRunner.assert.contains([200, 501], response.status);
      });
      
      testRunner.integration('should get available voices', async () => {
        const response = await fetch('http://localhost:3000/api/voices');
        
        testRunner.assert.equal(response.status, 200);
        
        const data = await response.json();
        testRunner.assert.truthy(data.success);
        testRunner.assert.greaterThan(data.data.length, 0);
      });
    });
    
    return await testRunner.run();
  }

  async runPerformanceTests() {
    console.log('⚡ Running Performance Tests...');
    
    return await AURATests.testPerformance();
  }

  async runAccessibilityTests() {
    console.log('♿ Running Accessibility Tests...');
    
    return await AURATests.testAccessibility();
  }

  async runE2ETests() {
    console.log('🎭 Running End-to-End Tests...');
    
    return await AURATests.testE2E();
  }

  generateComprehensiveReport(results) {
    console.log('\n📊 COMPREHENSIVE TEST REPORT');
    console.log('=====================================');
    
    const totalTime = this.endTime - this.startTime;
    let totalTests = 0;
    let totalPassed = 0;
    let totalFailed = 0;
    
    results.forEach((result, index) => {
      const category = ['Unit', 'Integration', 'Performance', 'Accessibility', 'E2E'][index];
      
      if (result.status === 'fulfilled') {
        const categoryResults = result.value.results;
        const passed = categoryResults.filter(r => r.status === 'passed').length;
        const failed = categoryResults.filter(r => r.status === 'failed').length;
        
        totalTests += categoryResults.length;
        totalPassed += passed;
        totalFailed += failed;
        
        console.log(`\n${category} Tests:`);
        console.log(`  Total: ${categoryResults.length}`);
        console.log(`  ✅ Passed: ${passed}`);
        console.log(`  ❌ Failed: ${failed}`);
        console.log(`  📈 Success Rate: ${((passed / categoryResults.length) * 100).toFixed(1)}%`);
        
        if (failed > 0) {
          console.log(`  Failed Tests:`);
          categoryResults
            .filter(r => r.status === 'failed')
            .forEach(r => {
              console.log(`    - ${r.name}: ${r.error}`);
            });
        }
      } else {
        console.log(`\n${category} Tests: ❌ FAILED`);
        console.log(`  Error: ${result.reason}`);
        totalFailed += 1;
      }
    });
    
    // Overall summary
    console.log('\n🎯 OVERALL SUMMARY');
    console.log('=====================================');
    console.log(`Total Tests: ${totalTests}`);
    console.log(`✅ Passed: ${totalPassed}`);
    console.log(`❌ Failed: ${totalFailed}`);
    console.log(`📈 Success Rate: ${((totalPassed / totalTests) * 100).toFixed(1)}%`);
    console.log(`⏱️  Total Time: ${totalTime.toFixed(2)}ms`);
    
    // Performance summary
    const performanceReport = performanceMonitor.generateReport();
    console.log('\n⚡ PERFORMANCE SUMMARY');
    console.log('=====================================');
    console.log(`Performance Score: ${performanceReport.score}/100`);
    console.log(`Optimization Level: ${performanceOptimizer.getStatus().level}`);
    
    if (performanceReport.recommendations.length > 0) {
      console.log('\n💡 RECOMMENDATIONS');
      console.log('=====================================');
      performanceReport.recommendations.forEach((rec, index) => {
        console.log(`${index + 1}. [${rec.severity.toUpperCase()}] ${rec.category}`);
        console.log(`   ${rec.message}`);
        console.log(`   Action: ${rec.action}`);
      });
    }
    
    // Generate JSON report
    this.generateJSONReport({
      summary: {
        totalTests,
        totalPassed,
        totalFailed,
        successRate: (totalPassed / totalTests) * 100,
        totalTime
      },
      performance: performanceReport,
      results: results.map(r => r.status === 'fulfilled' ? r.value : { error: r.reason }),
      timestamp: new Date().toISOString()
    });
    
    // Exit with appropriate code
    process.exit(totalFailed > 0 ? 1 : 0);
  }

  generateJSONReport(reportData) {
    const reportPath = './test-results.json';
    import('fs').then(fs => {
        fs.promises.writeFile(reportPath, JSON.stringify(reportData, null, 2))
            .then(() => console.log(`\n📄 Detailed report saved to: ${reportPath}`))
            .catch(err => console.error('Failed to save report:', err));
    });
}

// CLI interface
const printUsage = () => {
    console.log('AURA Test Suite Runner');
    console.log('Usage: node test-runner.js [options]');
    console.log('');
    console.log('Options:');
    console.log('  --help, -h     Show this help message');
    console.log('  --unit         Run only unit tests');
    console.log('  --integration   Run only integration tests');
    console.log('  --performance  Run only performance tests');
    console.log('  --accessibility Run only accessibility tests');
    console.log('  --e2e          Run only end-to-end tests');
    console.log('  --watch        Watch mode (re-run tests on changes)');
    console.log('');
    console.log('Examples:');
    console.log('  node test-runner.js                    # Run all tests');
    console.log('  node test-runner.js --unit            # Run unit tests only');
    console.log('  node test-runner.js --performance     # Run performance tests only');
};

async function main() {
    const args = process.argv.slice(2);
    const runner = new TestSuiteRunner();
  
    // Parse command line arguments
    if (args.includes('--help') || args.includes('-h')) {
        printUsage();
        return;
    }
  
    if (args.includes('--unit')) {
        await runner.runUnitTests();
        return;
    }
  
    if (args.includes('--integration')) {
        await runner.runIntegrationTests();
        return;
    }
  
    if (args.includes('--performance')) {
        await runner.runPerformanceTests();
        return;
    }
  
    if (args.includes('--accessibility')) {
        await runner.runAccessibilityTests();
        return;
    }
  
    if (args.includes('--e2e')) {
        await runner.runE2ETests();
        return;
    }
  
    if (args.includes('--watch')) {
        console.log('👀 Watch mode not implemented yet');
        console.log('Running all tests once...');
        await runner.runAllTests();
        return;
    }
  
    // Default: run all tests
    await runner.runAllTests();
}

// Handle uncaught errors
process.on('uncaughtException', (error) => {
    console.error('❌ Uncaught Exception:', error);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
});

// Run the test suite
if (import.meta.url) {
    main();
}

export { TestSuiteRunner };
