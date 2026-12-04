import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const PWA_MANIFEST = {
  id: '/',
  name: 'Al Miftah Academy — Social Media Content Planner',
  short_name: 'Al Miftah',
  description:
    'Monthly social media content & story schedule, 2-hour reminders, and workflow tracker for Al Miftah Academy.',
  theme_color: '#0B132B',
  background_color: '#EEF2F7',
  display: 'standalone' as const,
  display_override: ['standalone', 'minimal-ui'] as ('standalone' | 'minimal-ui')[],
  prefer_related_applications: false,
  orientation: 'any' as const,
  start_url: '/',
  scope: '/',
  icons: [
    {
      src: '/pwa-192x192.png',
      sizes: '192x192',
      type: 'image/png',
      purpose: 'any',
    },
    {
      src: '/pwa-512x512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'any',
    },
    {
      src: '/pwa-maskable-512x512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable',
    },
  ],
};

export default defineConfig(() => {
  const disableHmr = process.env.DISABLE_HMR === 'true';

  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.ico',
          'apple-touch-icon.png',
          'icon.svg',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: PWA_MANIFEST,
        workbox: {
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          manifestTransforms: [
            async (entries) => ({
              manifest: entries.filter((entry) => !entry.url.endsWith('manifest.webmanifest')),
            }),
          ],
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [
            /^\/__/,
            /^\/\.netlify/,
            /^\/manifest\.webmanifest/,
            /^\/logo-icon/,
            /^\/api/,
          ],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: !disableHmr,
          type: 'module',
        },
      }),
      // When HMR is disabled in AI Studio dev preview, serve manifest & SW directly without Vite HMR bridge
      ...(disableHmr
        ? [
            {
              name: 'aistudio-dev-pwa-middleware',
              apply: 'serve' as const,
              transformIndexHtml(html: string) {
                if (html.includes('rel="manifest"')) return html;
                return html.replace(
                  '</head>',
                  '  <link rel="manifest" href="/manifest.webmanifest" />\n  </head>'
                );
              },
              configureServer(server: {
                middlewares: {
                  use: (
                    fn: (
                      req: { url?: string },
                      res: {
                        statusCode: number;
                        setHeader: (name: string, value: string) => void;
                        end: (body: string) => void;
                      },
                      next: () => void
                    ) => void
                  ) => void;
                };
              }) {
                server.middlewares.use((req, res, next) => {
                  const pathname = (req.url || '').split('?')[0];
                  if (pathname === '/manifest.webmanifest') {
                    res.statusCode = 200;
                    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
                    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
                    res.end(JSON.stringify(PWA_MANIFEST, null, 2));
                    return;
                  }
                  if (pathname === '/sw.js') {
                    res.statusCode = 200;
                    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
                    res.setHeader('Service-Worker-Allowed', '/');
                    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
                    res.end(
                      [
                        "self.addEventListener('install', () => self.skipWaiting());",
                        "self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));",
                        "self.addEventListener('fetch', () => {});",
                      ].join('\n')
                    );
                    return;
                  }
                  next();
                });
              },
            },
          ]
        : []),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
