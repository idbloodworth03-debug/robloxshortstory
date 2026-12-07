// A tiny static server for the renderer page: /engine/*, /characters/* and /three/* (cfg.paths.three) only.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, abs } from '../lib/util.ts';

const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.yaml': 'text/plain', '.wasm': 'application/wasm' };

export type Server = { port: number; url: (p: string) => string; close: () => void };

export function serve(cfg: any): Promise<Server> {
  const roots: Record<string, string> = { engine: path.join(ROOT, 'engine'), characters: path.join(ROOT, 'characters'), three: abs(cfg.paths?.three ?? 'tools/storyboard/node_modules/three') };
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const parts = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname).split('/').filter(Boolean);
      const root = roots[parts[0] ?? ''];
      const p = root ? path.join(root, ...parts.slice(1)) : '';
      if (!root || !p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(p).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => {
      const port = (srv.address() as any).port;
      resolve({ port, url: (p) => `http://127.0.0.1:${port}/${p.replace(/^\//, '')}`, close: () => { srv.close(); srv.closeAllConnections(); } });
    });
  });
}
