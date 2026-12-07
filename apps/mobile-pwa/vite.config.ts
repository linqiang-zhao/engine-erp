import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@erp/shared': resolve(root, '../../packages/shared/src/index.ts'),
      '@': resolve(root, 'src')
    }
  },
  server: {
    host: '0.0.0.0',
    allowedHosts: true
  }
});
