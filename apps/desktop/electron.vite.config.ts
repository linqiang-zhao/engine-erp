import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import semiTheming from '@douyinfe/semi-vite-plugin';
import { defineConfig, externalizeDepsPlugin } from 'electron-vite';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    build: {
      rollupOptions: {
        input: { index: resolve(root, 'src/main/index.ts') }
      }
    }
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: {
      rollupOptions: {
        input: { index: resolve(root, 'src/preload/index.ts') }
      }
    }
  },
  renderer: {
    plugins: [react(), semiTheming({ cssLayer: true })],
    resolve: {
      alias: {
        '@': resolve(root, 'src/renderer'),
        '@erp/shared': resolve(root, '../../packages/shared/src/index.ts')
      }
    },
    server: {
      host: '0.0.0.0',
      allowedHosts: true
    },
    build: {
      rollupOptions: {
        input: resolve(root, 'src/renderer/index.html')
      }
    }
  }
});
