import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Images used inside the email signature are referenced by absolute URL from
// every email that carries the signature. They are therefore emitted with a
// stable, un-hashed file name (dist/email/<name>) so that redeploys never
// break signatures already installed in Outlook or Gmail.
const SIGNATURE_ASSET_PREFIX = 'a365-sig-';

function assetFileName(assetInfo) {
  const name = (assetInfo.names && assetInfo.names[0]) || assetInfo.name || '';
  if (name.startsWith(SIGNATURE_ASSET_PREFIX)) {
    return 'email/[name][extname]';
  }
  return 'assets/[name]-[hash][extname]';
}

export default defineConfig({
  plugins: [react()],
  base: '/',
  server: {
    port: 5173,
    open: true
  },
  preview: {
    port: 4173
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    // Never inline images as base64: Gmail strips data-URI images from signatures.
    assetsInlineLimit: 0,
    rollupOptions: {
      output: {
        assetFileNames: assetFileName
      }
    }
  }
});
