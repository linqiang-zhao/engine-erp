import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['apps/**/test/**/*.spec.ts'],
    exclude: ['tests/e2e/**', '**/node_modules/**']
  }
});
