// Tiny static server for the built game. node tools/serve.mjs [--port 4173] [--no-open]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { spawn } from 'node:child_process';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist'); const args = process.argv.slice(2);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.glb': 'model/gltf-binary', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
if (!fs.existsSync(path.join(root, 'index.html'))) { console.error('The built game is missing (dist/index.html). Run: npm install && npm run build'); process.exit(1); }
const server = http.createServer((req, res) => {
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  const file = path.normalize(path.join(root, p === '/' ? 'index.html' : p)); if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  fs.stat(file, (e, s) => { if (e || !s.isFile()) { res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'content-length': s.size, 'cache-control': 'no-cache' }); if (req.method === 'HEAD') res.end(); else fs.createReadStream(file).pipe(res); });
});
let port = Number(args[args.indexOf('--port') + 1]) || 4173, tries = 0;
server.on('error', (e) => { if (e.code === 'EADDRINUSE' && tries++ < 20) server.listen(++port, '127.0.0.1'); else { console.error(e.message); process.exit(1); } });
server.on('listening', () => { const url = `http://localhost:${port}/`; console.log(`\n  FELLKIN is running at ${url}\n  Leave this window open while you play. Close it to stop.\n`); if (!args.includes('--no-open')) { if (process.platform === 'win32') spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref(); else spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [url], { detached: true, stdio: 'ignore' }).unref(); } });
server.listen(port, '127.0.0.1');
