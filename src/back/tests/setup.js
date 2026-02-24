/**
 * Test setup configuration for integration tests
 */

import { jest } from '@jest/globals';

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.DATABASE_PATH = ':memory:'; // Use in-memory database for tests
process.env.DOCS_DIRECTORY = './test-docs';

// Suppress console output during tests unless explicitly needed
const originalConsole = { ...console };

global.beforeEach(() => {
  console.log = jest.fn();
  console.info = jest.fn();
  console.warn = jest.fn();
  console.error = jest.fn();
});

global.afterEach(() => {
  Object.assign(console, originalConsole);
});