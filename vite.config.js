import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { execSync } from 'node:child_process';

// The version shown at the bottom of Home: the day it was built (South African time) and the
// commit it was built from, so you can tell at a glance whether a phone has the latest.
function version() {
  let sha = process.env.VERCEL_GIT_COMMIT_SHA || '';
  if (!sha) { try { sha = execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch (e) { sha = ''; } }
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Johannesburg' }).format(new Date()).replaceAll('-', '.');
  return sha ? day + ' · ' + sha.slice(0, 7) : day;
}

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(version()) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'favicon.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Fore Birdies',
        short_name: 'Fore Birdies',
        description: 'Keep score with your mates, hole by hole. Score it. Share it. Rub it in.',
        theme_color: '#1F5D3A',
        background_color: '#F3F6F1',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // The course list and its greens too, so distances work with no signal on the course.
        globPatterns: ['**/*.{js,css,html,svg,png,ico}', 'courses/*.json'],
        // The hole map needs signal for its photos anyway, so its map library isn't stored offline.
        globIgnores: ['**/HoleMap-*'],
        // Cache the Google Fonts so the app still looks right with no signal on the course.
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
});
