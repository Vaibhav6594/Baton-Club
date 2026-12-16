import http from 'node:http'; import { readFile } from 'node:fs/promises'; import path from 'node:path';
import { createHandler } from '../netlify/functions/handler.mjs';
const mem = new Map(), tags = new Map(); let ver = 0;
const put = (k, v, o) => { if (o?.onlyIfMatch && tags.get(k) !== o.onlyIfMatch) return { modified: false }; if (o?.onlyIfNew && mem.has(k)) return { modified: false }; mem.set(k, v); tags.set(k, '"v' + (++ver) + '"'); return { modified: true, etag: tags.get(k) }; };
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const store = {
  async get(k, o) { const v = mem.get(k); if (v === undefined) return null; if (o?.type === 'json') return JSON.parse(v); if (o?.type === 'arrayBuffer') return v; return v; },
  async set(k, v, o) { return put(k, v, o); },
  async getWithMetadata(k, o) { const data = await this.get(k, o); return data === null ? null : { data, etag: tags.get(k), metadata: {} }; },
  async delete(k) { mem.delete(k); },
  async setJSON(k, v, o) { return put(k, JSON.stringify(v), o); },
  async list({ prefix }) { return { blobs: [...mem.keys()].filter(k => k.startsWith(prefix)).map(key => ({ key })), directories: [] }; },
};
const handle = createHandler(store, { groupsPerHour: 3, photosPerHour: 3 });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
http.createServer({ maxHeaderSize: 65536 }, async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    let body = ''; for await (const c of req) body += c;
    const r = await handle(new Request(url, { method: req.method, headers: req.headers, body: req.method === 'POST' ? body : undefined }), { ip: req.headers['x-test-ip'] || null });
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); return;
  }
  let p = url.pathname.startsWith('/g/') || url.pathname === '/' ? '/index.html' : url.pathname;
  try { const f = await readFile(path.join('public', p)); res.writeHead(200, { 'content-type': types[path.extname(p)] || 'text/plain', 'content-security-policy': CSP }); res.end(f); }
  catch { res.writeHead(404); res.end('nf'); }
}).listen(8787, () => console.log('up'));
