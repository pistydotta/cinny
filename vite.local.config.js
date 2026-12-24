// Local integration frontend: reuses the existing bze2e Docker services.
import { mergeConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import base from './vite.config';

const origin = 'http://127.0.0.1:8082';
// Another local stack (docs/calls.md) instead of the shared bze2e one.
const {
  LOCAL_API = 'http://127.0.0.1:3999',
  LOCAL_SYNAPSE = 'http://127.0.0.1:8008',
  LOCAL_CALL_TOKENS = 'http://127.0.0.1:8091',
  LOCAL_LIVEKIT = 'ws://127.0.0.1:7880',
} = process.env;
export default mergeConfig(base, {
  cacheDir: 'node_modules/.vite-local',
  server: {
    host: '127.0.0.1',
    port: 8082,
    strictPort: true,
    proxy: {
      '/api': { target: LOCAL_API, changeOrigin: true },
      '/_matrix': { target: LOCAL_SYNAPSE, changeOrigin: true },
      '/_synapse': { target: LOCAL_SYNAPSE, changeOrigin: true },
    },
  },
  plugins: [
    {
      name: 'blazeroom-local-config',
      enforce: 'pre',
      transform(code, id) {
        // The isolated test server uses a .test Matrix ID without public DNS.
        if (id.endsWith('/pages/client/AutoDiscovery.tsx'))
          return code.replace('server ?? userId', 'window.location.origin');
        return undefined;
      },
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (!/^localhost:\d+$/.test(req.headers.host ?? '')) {
            next();
            return;
          }
          if (req.url === '/local-share-demo') {
            res.setHeader('Content-Type', 'text/html');
            res.end(`<script>sessionStorage.setItem('blazeroom-local-share-demo', 'true');
              location.replace('/');</script>`);
            return;
          }
          if (req.url !== '/public/element-call/blazeroom/blazeroom-screenshare.js') {
            next();
            return;
          }
          const bridge = fs.readFileSync('src/element-call/blazeroom-screenshare.js', 'utf8');
          res.setHeader('Content-Type', 'application/javascript');
          res.setHeader('Cache-Control', 'no-store');
          res.end(`import '/src/dev/localShareDemo.js';\n${bridge}`);
        });
        server.middlewares.use(async (req, res, next) => {
          if (req.url.startsWith('/local-sfu/')) {
            const requestOrigin = req.headers.origin;
            if (/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(requestOrigin ?? '')) {
              res.setHeader('Access-Control-Allow-Origin', requestOrigin);
              res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
              res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
              res.setHeader('Vary', 'Origin');
            }
            if (req.method === 'OPTIONS') {
              res.statusCode = 204;
              res.end();
              return;
            }
            try {
              let body = '';
              // This runs in Node; no browser iterator polyfill is bundled.
              // eslint-disable-next-line no-restricted-syntax
              for await (const chunk of req) {
                body += chunk.toString();
                if (body.length > 65536) {
                  res.statusCode = 413;
                  res.end();
                  return;
                }
              }
              const upstream = await fetch(
                `${LOCAL_CALL_TOKENS}${req.url.slice('/local-sfu'.length)}`,
                {
                  method: req.method,
                  headers: { 'Content-Type': 'application/json' },
                  ...(body ? { body } : {}),
                  signal: AbortSignal.timeout(15000),
                }
              );
              const data = await upstream.json();
              if (upstream.ok && data.url) data.url = LOCAL_LIVEKIT;
              res.statusCode = upstream.status;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(data));
            } catch {
              res.statusCode = 502;
              res.end(JSON.stringify({ error: 'local_voice_unavailable' }));
            }
            return;
          }
          if (req.url.split('?')[0].endsWith('/matrix_sdk_crypto_wasm_bg.wasm')) {
            res.setHeader('Content-Type', 'application/wasm');
            fs.createReadStream(
              path.resolve(
                'node_modules/@matrix-org/matrix-sdk-crypto-wasm/pkg/matrix_sdk_crypto_wasm_bg.wasm'
              )
            ).pipe(res);
            return;
          }
          // Follow the request's host so a second checkout can run on another port.
          const localOrigin = /^(localhost|127\.0\.0\.1):\d+$/.test(req.headers.host ?? '')
            ? `http://${req.headers.host}`
            : origin;
          const configs = {
            '/public/element-call/config.json': {
              ...JSON.parse(
                fs.readFileSync(
                  path.resolve('node_modules/@element-hq/element-call-embedded/dist/config.json'),
                  'utf8'
                )
              ),
              livekit: { livekit_service_url: `${localOrigin}/local-sfu` },
            },
            '/config.json': {
              defaultHomeserver: 0,
              homeserverList: [localOrigin],
              allowCustomHomeservers: false,
              hashRouter: { enabled: false, basename: '/' },
              featuredCommunities: { openAsDefault: false, spaces: [], rooms: [], servers: [] },
            },
            '/.well-known/matrix/client': {
              'm.homeserver': { base_url: localOrigin },
              'org.matrix.msc4143.rtc_foci': [
                { type: 'livekit', livekit_service_url: `${localOrigin}/local-sfu` },
              ],
            },
          };
          const config = configs[req.url];
          if (!config) {
            next();
            return;
          }
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify(config));
        });
      },
    },
  ],
});
