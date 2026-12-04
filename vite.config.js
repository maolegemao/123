import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';

function offlineServiceWorker() {
  let outDir = path.resolve(process.cwd(), 'dist');
  return {
    name: 'folded-atlas-offline-service-worker',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      if (!fs.existsSync(outDir)) return;
      const files = [];
      const walk = (directory) => {
        for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
          const fullPath = path.join(directory, entry.name);
          if (entry.isDirectory()) {
            walk(fullPath);
          } else if (entry.isFile() && entry.name !== 'sw.js') {
            files.push(fullPath);
          }
        }
      };
      walk(outDir);
      files.sort();
      const hash = createHash('sha256');
      for (const file of files) {
        hash.update(path.relative(outDir, file).replace(/\\/g, '/'));
        hash.update(fs.readFileSync(file));
      }
      const version = hash.digest('hex').slice(0, 12);
      const urls = files.map((file) => `./${path.relative(outDir, file).replace(/\\/g, '/')}`);
      const source = `/* The Folded Atlas offline cache · generated ${new Date().toISOString()} */
'use strict';
const VERSION = ${JSON.stringify(version)};
const CACHE_PREFIX = 'folded-atlas-';
const CACHE_NAME = CACHE_PREFIX + VERSION;
const ASSET_PATHS = ${JSON.stringify(urls)};
const SCOPE = self.registration.scope;
const INDEX_URL = new URL('index.html', SCOPE).href;
const ASSETS = [...new Set(ASSET_PATHS.map((asset) => new URL(asset, SCOPE).href))];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll([...new Set([...ASSETS, INDEX_URL])]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const requestUrl = new URL(request.url);
  if (requestUrl.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(INDEX_URL, response.clone());
        }
        return response;
      } catch (error) {
        return (await caches.match(INDEX_URL)) || (await caches.match(request)) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      return (await caches.match(INDEX_URL)) || Response.error();
    }
  })());
});
`;
      fs.writeFileSync(path.join(outDir, 'sw.js'), source, 'utf8');
      console.log(`  offline cache prepared: ${files.length} files · version ${version}`);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [offlineServiceWorker()],
  server: {
    port: 5178,
    host: '0.0.0.0',
    watch: {
      ignored: [
        '**/.tmp/**',
        '**/*.tmp',
        '**/*.tmpdir/**',
        '**/.*.tmpdir/**',
      ],
    },
  },
  preview: {
    port: 4178,
  },
  build: {
    chunkSizeWarningLimit: 900,
  },
});
