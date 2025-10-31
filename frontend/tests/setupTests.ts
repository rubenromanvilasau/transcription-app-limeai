import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

// Ensure React is in development mode for tests
// This is critical for act() to work properly
if (typeof process !== 'undefined') {
  process.env.NODE_ENV = 'development';
}

// Set global __DEV__ to true for React development mode
if (typeof globalThis !== 'undefined') {
  (globalThis as any).__DEV__ = true;
}

// Cleanup after each test
afterEach(() => {
  cleanup();
});
