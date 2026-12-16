import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: true, // aynı Wi-Fi'deki iPhone'dan açabilmek için
    port: 5173,
  },
});
