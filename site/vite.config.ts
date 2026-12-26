import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const CSP = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "font-src 'self'", "img-src 'self'",
  "connect-src 'self'", "base-uri 'none'", "form-action 'none'",
].join('; ');

export default defineConfig({
  // Relative, so the same build works at any path on GitHub Pages.
  base: './',
  plugins: [
    react(),
    {
      name: 'content-security-policy',
      apply: 'build', // the dev server needs inline scripts
      transformIndexHtml: () => [
        { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' },
      ],
    },
  ],
  // The Content Security Policy in index.html allows files only, not data: URLs.
  build: { assetsInlineLimit: 0 },
  test: { environment: 'jsdom', include: ['tests/**/*.test.{ts,tsx}'] },
});
