import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: {
    dedupe: ['react', 'react-dom']
  },
  base: process.env.VITE_BASE_PATH || (process.env.RENDER ? '/admin/' : '/'),
  server: {
    port: 3003,
    host: true
  }
});

