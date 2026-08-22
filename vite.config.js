import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './', // Ensures relative asset paths work on GitHub Pages subpaths and Firebase Hosting
  server: {
    port: 3000,
    open: false,
  }
});
