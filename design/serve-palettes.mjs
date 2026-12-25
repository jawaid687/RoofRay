// Local server for the palette explorer. No dependencies; not part of the app.
//   node design/serve-palettes.mjs          → http://localhost:4321/palette-explorer.html
// It serves a preview build of the app (design/palette-app) on the same origin as the explorer,
// so colours can be overridden inside it. There is no advisor API here, so no Gemini calls can happen.
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const app = join(here, 'palette-app');
const PORT = Number(process.env.PORT) || 4321;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.ktx2': 'image/ktx2', '.wasm': 'application/wasm' };

if (!existsSync(join(app, 'index.html'))) {
  console.error('Preview build missing. Run first:\n  npx vite build --outDir design/palette-app --emptyOutDir');
  process.exit(1);
}

createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (req.method === 'POST' && path === '/selection') {
      // Only the explorer itself may write the selection.
      if (req.headers.origin !== `http://${req.headers.host}`) { res.writeHead(403).end(); return; }
      let body = '';
      for await (const chunk of req) { body += chunk; if (body.length > 100_000) { res.writeHead(413).end(); return; } }
      await writeFile(join(here, 'palette-selection.json'), JSON.stringify(JSON.parse(body), null, 2));
      res.writeHead(204).end();
      return;
    }
    if (path.startsWith('/api/')) { res.writeHead(404).end(); return; }
    let file = path === '/palette-explorer.html' ? join(here, 'palette-explorer.html') : resolve(app, '.' + path);
    if (file !== join(here, 'palette-explorer.html') && !file.startsWith(app + sep)) file = join(app, 'index.html');
    if (!existsSync(file) || statSync(file).isDirectory()) file = join(app, 'index.html'); // app routes
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(await readFile(file));
  } catch (error) {
    res.writeHead(400).end(String(error.message));
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Palette explorer: http://localhost:${PORT}/palette-explorer.html`));
