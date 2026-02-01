
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  define: {
    // Этот блок гарантирует, что process.env.API_KEY будет доступен в браузере,
    // подставляя значение из секретов Vercel во время сборки.
    'process.env.API_KEY': JSON.stringify(process.env.API_KEY)
  }
});
