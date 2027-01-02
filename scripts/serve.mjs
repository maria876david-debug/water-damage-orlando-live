import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { extname, join } from 'node:path';
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.xml': 'application/xml', '.txt': 'text/plain' };
createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  let f = join('.', p);
  if (!existsSync(f) || statSync(f).isDirectory()) { if (existsSync(f + '.html')) f += '.html'; else { res.writeHead(404); return res.end('nf'); } }
  const body = readFileSync(f);
  const type = types[extname(f)] || 'application/octet-stream';
  const headers = { 'Content-Type': type, 'Cache-Control': 'public, max-age=31536000, immutable' };
  if (/text|json|xml|svg/.test(type) && (req.headers['accept-encoding'] || '').includes('gzip')) { headers['Content-Encoding'] = 'gzip'; res.writeHead(200, headers); return res.end(gzipSync(body)); }
  res.writeHead(200, headers); res.end(body);
}).listen(8000);
