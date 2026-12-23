// `npm run start:games`: the real game screens at /games/... with a stubbed login, against the
// in-memory API of api/dev/games-preview.mjs. See docs/games-on-phones.md in the monorepo.
import { mergeConfig } from 'vite';
import base from './vite.config';

const port = Number(process.env.GAMES_PORT ?? 8077);
const api = `http://127.0.0.1:${process.env.GAMES_API_PORT ?? 3077}`;

export default mergeConfig(
  {
    ...base,
    plugins: base.plugins.flat(9).filter((p) => p && !String(p.name).startsWith('vite-plugin-pwa')),
    server: { ...base.server, proxy: { '/api': { target: api, ws: true } } },
  },
  {
    cacheDir: 'node_modules/.vite-games',
    server: { host: '127.0.0.1', port, strictPort: true, hmr: false },
    plugins: [
      {
        name: 'games-preview',
        configureServer(server) {
          server.middlewares.use((req, _res, next) => {
            if (/^\/games\//.test(req.url) && /text\/html/.test(req.headers.accept ?? ''))
              req.url = '/src/dev/games-preview.html';
            next();
          });
        },
      },
    ],
  }
);
