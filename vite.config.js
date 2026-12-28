import { defineConfig } from 'vite';
import pkg from './package.json' with { type: 'json' };

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  server: {
    host: true, // aynı Wi-Fi'deki iPhone'dan açabilmek için
    port: 5173,
  },
});
