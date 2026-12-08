import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const siteUrl = (env.VITE_SITE_URL || '').replace(/\/+$/, '');

  return {
    plugins: [
      {
        name: 'html-site-url',
        transformIndexHtml(html) {
          return html.replace(/__SITE_URL__/g, siteUrl);
        },
      },
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
          includeAssets: ['favicon.svg', 'og-image.png', 'birthday-photo.jpg', 'icons/*.png', 'draco/*'],
          workbox: {
            maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
            // Precache ONLY app shell + critical hero GLBs; runtime-cache remaining GLBs and audio
            globPatterns: [
              '**/*.{js,css,html,svg,png,jpg,woff2,wasm}',
            'models/gift-box.glb',
            'models/air-balloons.glb',
            'models/crown.glb',
            'card.config.json',
          ],
          runtimeCaching: [
            {
              urlPattern: /\/models\/.*\.glb$/,
              handler: 'CacheFirst',
              options: {
                cacheName: 'birthday-3d-models',
                expiration: { maxEntries: 16, maxAgeSeconds: 60 * 60 * 24 * 30 },
              },
            },
            {
              urlPattern: /\/audio\/.*\.wav$/,
              handler: 'CacheFirst',
              options: {
                cacheName: 'birthday-audio',
                expiration: { maxEntries: 12, maxAgeSeconds: 60 * 60 * 24 * 30 },
              },
            },
          ],
        },
        manifest: {
          name: 'Happy Birthday Card — 3D Interactive Experience',
          short_name: 'Birthday Card',
          description:
            'An interactive 3D birthday story, countdown, and celebration experience.',
          theme_color: '#1a0b3b',
          background_color: '#0a061c',
          display: 'standalone',
          start_url: '/',
          icons: [
            {
              src: '/icons/icon-192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: '/icons/icon-512.png',
              sizes: '512x512',
              type: 'image/png',
            },
            {
              src: '/icons/icon-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
      }),
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/scheduler/')
            ) {
              return 'react-vendor';
            }
            if (id.includes('node_modules/framer-motion/')) {
              return 'motion';
            }
            if (
              id.includes('node_modules/three/') ||
              id.includes('node_modules/three-stdlib/')
            ) {
              return 'three';
            }
            if (
              id.includes('node_modules/@react-three/fiber/') ||
              id.includes('node_modules/@react-three/drei/') ||
              id.includes('node_modules/camera-controls/')
            ) {
              return 'drei';
            }
            if (
              id.includes('node_modules/@react-three/postprocessing/') ||
              id.includes('node_modules/postprocessing/')
            ) {
              return 'postprocessing';
            }
          },
        },
      },
    },
  };
});
