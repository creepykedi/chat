/* eslint-disable */
// Setup test environment variables for E2E tests
// This file is loaded before each test suite

console.log('[TEST SETUP] ===== SETUP FILE EXECUTING =====');
console.log('[TEST SETUP] Current NODE_ENV:', process.env.NODE_ENV);
console.log('[TEST SETUP] Current REDIS_PORT before override:', process.env.REDIS_PORT);

// Override database configuration for tests
process.env.DB_HOST = process.env.TEST_DB_HOST || 'test-db';
process.env.DB_PORT = process.env.TEST_DB_PORT || '5432';
process.env.DB_USER = process.env.TEST_DB_USER || 'postgres';
process.env.DB_PASS = process.env.TEST_DB_PASS || 'postgres';
process.env.DB_NAME = process.env.TEST_DB_NAME || 'test_db';

// Override Redis configuration for tests
// Note: Inside Docker network, Redis runs on default port 6379
// The 6380 port is only for external access
process.env.REDIS_HOST = process.env.TEST_REDIS_HOST || 'test-redis';
process.env.REDIS_PORT = process.env.TEST_REDIS_PORT || '6379';

// Set test environment
process.env.NODE_ENV = 'test';

console.log('[Test Setup] Using test database:', {
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  redis_host: process.env.REDIS_HOST,
  redis_port: process.env.REDIS_PORT,
});
console.log('[TEST SETUP] ===== SETUP FILE COMPLETE =====');