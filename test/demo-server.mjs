// Local server with seeded demo groups (history backdated) for screenshots.
import http from 'node:http'; import { readFile, writeFile } from 'node:fs/promises'; import path from 'node:path';
import { createHandler } from '../netlify/functions/handler.mjs';
import { todayIn, addDays } from '../public/logic.js';
const mem = new Map();
const store = {
  async get(k, o) { const v = mem.get(k); if (v === undefined) return null; if (o?.type === 'json') return JSON.parse(v); return v; },
  async set(k, v) { mem.set(k, v); }, async delete(k) { mem.delete(k); },
  async setJSON(k, v) { mem.set(k, JSON.stringify(v)); },
  async getWithMetadata(k, o) { const data = await this.get(k, o); return data === null ? null : { data, metadata: {} }; },
  async list({ prefix }) { return { blobs: [...mem.keys()].filter(k => k.startsWith(prefix)).map(key => ({ key })) }; },
};
const handle = createHandler(store);
const call = async (p, b) => { const r = await handle(new Request('http://x/api/' + p, { method: 'POST', body: JSON.stringify(b) })); return r.json(); };
// Demo photos are not in the repo. Point DEMO_IMG at a folder holding f1.jpg to f6.jpg and p1.jpg to p5.jpg.
const IMG = path.join(process.env.DEMO_IMG || 'demo-img', '/');
const pic = async f => 'data:image/jpeg;base64,' + (await readFile(IMG + f)).toString('base64');
const tz = 'Europe/Berlin', today = todayIn(tz);
const NAMES = ['Vaibhav', 'Meera', 'Arjun', 'Kabir', 'Rohan'];
const edit = (g, id, fn) => { const k = `g/${g}/m/${id}`; const m = JSON.parse(mem.get(k)); fn(m); mem.set(k, JSON.stringify(m)); };
async function group(name, chapter, potVotes) {
  const r = await call('groups', { groupName: name, yourName: NAMES[0], tz, chapter });
  const g = r.group.id, ch = r.group.chapters[0], ids = [{ memberId: r.member.id, token: r.token }];
  for (const n of NAMES.slice(1)) { const j = await call(`groups/${g}/join`, { name: n, potChapter: ch.id, potVote: potVotes?.[ids.length] }); ids.push({ memberId: j.member.id, token: j.token }); }
  for (let i = 0; i < 5; i++) {
    await call(`groups/${g}/avatar`, { ...ids[i], photo: await pic(`p${i + 1}.jpg`) });
    edit(g, ids[i].memberId, m => { m.joinedAt = '2026-11-25T10:00:00Z'; if (potVotes?.[i]) m.pot = { [ch.id]: { vote: potVotes[i], paid: i !== 3 } }; });
  }
  return { g, ch, ids };
}
const out = {};
// 1. Squats ramp with pot
{
  const { g, ch, ids } = await group('Ten-a-Day Club', { kind: 'count', name: 'Squats', unit: 'squats', start: 10, step: 10, buffers: 4, slipFee: 2, potAmount: 20, potEndings: ['winner', 'split', 'dinner'], startDate: '2026-12-01', endDate: '2026-12-31' }, ['winner', 'dinner', 'dinner', 'split', 'dinner']);
  const miss = { 0: [], 1: [], 2: ['2026-12-09'], 3: ['2026-12-04', '2026-12-11'], 4: ['2026-12-13'] };
  const rest = { 0: ['2026-12-07'], 1: ['2026-12-06', '2026-12-14'], 2: [], 3: [], 4: ['2026-12-08'] };
  const todayCount = [85, 160, 160, 40, 0];
  ids.forEach((id, i) => edit(g, id.memberId, m => {
    m.logs[ch.id] = {}; m.landings[ch.id] = rest[i]; let n = 0;
    for (let d = '2026-12-01'; d < today; d = addDays(d, 1)) { if (rest[i].includes(d)) continue; n++; if (!miss[i].includes(d)) m.logs[ch.id][d] = 10 + 10 * (n - 1); }
    if (todayCount[i]) m.logs[ch.id][today] = todayCount[i];
    if (i === 4) m.landings[ch.id].push(today);
  }));
  out.squats = { g, me: ids[0] };
}
// 2. Best dish of the week (best entry wins, weekly, photo)
{
  const { g, ch, ids } = await group('Supper Club', { kind: 'checkin', scoring: 'best', proof: 'photo', cadence: 'weekly', name: 'Best dish', nextPicker: 'winner', startDate: '2026-12-01', endDate: '2026-12-28' });
  const notes = ['', 'Dal makhani, slow cooked overnight', 'First try at ramen from scratch', 'Shakshuka for six', 'Lemon tart. Crust held!'];
  for (let i = 1; i < 5; i++) for (const [w, f] of [['w1', `f${i + 1}.jpg`], ['w2', `f${(i % 5) + 2}.jpg`], ['w3', `f${i + 1}.jpg`]]) {
    if (w === 'w3' && i === 4) continue;
    const ph = await pic(f === 'f2.jpg' ? 'f2big.jpg' : f);
    const r = await handle(new Request('http://x/api/x', { method: 'POST', body: '{}' })); void r;
    const pid = 'd' + i + w; mem.set(`g/${g}/p/${pid}`, Buffer.from(ph.split(',')[1], 'base64'));
    edit(g, ids[i].memberId, m => { m.checkins[ch.id] ||= {}; m.checkins[ch.id][w] = { at: new Date(Date.now() - (w === 'w3' ? 5 : 200) * 3600e3).toISOString(), note: notes[i], photo: pid }; });
  }
  edit(g, ids[0].memberId, m => { m.checkins[ch.id] = { w1: { at: '2026-12-05T18:00:00Z', note: 'Paneer tikka', photo: null }, w2: { at: '2026-12-12T18:00:00Z', note: 'Biryani for the flat', photo: null } }; });
  const fav = { w1: [2, 1, 2, 2, 1], w2: [1, 3, 1, 1, 3] }; // who each member picked
  ids.forEach((id, i) => edit(g, id.memberId, m => { m.votes[ch.id] = {}; for (const w of ['w1', 'w2']) if (fav[w][i] !== i) m.votes[ch.id]['fav|' + w] = ids[fav[w][i]].memberId; }));
  out.best = { g, me: ids[0] };
}
// 3. Pool
{
  const { g, ch, ids } = await group('Run Club', { kind: 'pool', name: 'Kilometres together', unit: 'km', goal: 500, cadence: 'daily', startDate: '2026-12-01', endDate: '2026-12-31', stake: 'Miss the goal and we all do a 10k on Jan 1' });
  const per = [4.2, 6, 3.1, 5.5, 2.4];
  ids.forEach((id, i) => edit(g, id.memberId, m => { m.logs[ch.id] = {}; for (let d = '2026-12-01'; d < today; d = addDays(d, 1)) if ((d.charCodeAt(9) + i) % 3) m.logs[ch.id][d] = per[i]; }));
  out.pool = { g, me: ids[0] };
}
// 4. Score, lower wins, weekly
{
  const { g, ch, ids } = await group('Parkrun Crew', { kind: 'score', better: 'low', name: '5k time', unit: 'minutes', cadence: 'weekly', buffers: 1, slipFee: 5, startDate: '2026-12-01', endDate: '2026-12-28' });
  const t = [[27.4, 26.9, null], [24.1, 23.8, 23.5], [29.0, null, 28.2], [31.2, 30.5, null], [25.6, 25.0, 24.7]];
  ids.forEach((id, i) => edit(g, id.memberId, m => { m.logs[ch.id] = {}; t[i].forEach((v, w) => { if (v != null) m.logs[ch.id]['w' + (w + 1)] = v; }); }));
  out.score = { g, me: ids[0] };
}
// 5. Bingo
{
  const sq = ['Swim in the sea', 'Cook for six', 'Watch a sunrise', 'Call grandma', 'Read a whole book', 'Climb something', 'Phone-free day', 'Try a new sport', 'Write a letter'];
  const { g, ch, ids } = await group('Winter Bingo', { kind: 'bingo', name: 'December bingo', squares: sq, proof: 'optional', nextPicker: 'random', startDate: '2026-12-01', endDate: '2026-12-31' });
  const done = [[1, 2, 4, 6], [0, 4, 8, 3], [2, 5], [1], [0, 1, 2, 7, 4]];
  for (let i = 0; i < 5; i++) for (const s of done[i]) {
    let photo = null;
    if (i === 0 && s !== 6) { photo = 'bg' + s; mem.set(`g/${g}/p/${photo}`, await readFile(IMG + ['f1.jpg', 'f2.jpg', 'f3.jpg', 'f4.jpg', 'f5.jpg', 'f6.jpg'][s % 6])); }
    edit(g, ids[i].memberId, m => { m.checkins[ch.id] ||= {}; m.checkins[ch.id]['b' + s] = { at: '2026-12-10T10:00:00Z', note: '', photo }; });
  }
  out.bingo = { g, me: ids[0] };
}
await writeFile('/tmp/demo.json', JSON.stringify(out));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
http.createServer({ maxHeaderSize: 65536 }, async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    let body = ''; for await (const c of req) body += c;
    const r = await handle(new Request(url, { method: req.method, headers: req.headers, body: req.method === 'POST' ? body : undefined }));
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); return;
  }
  const p = url.pathname.startsWith('/g/') || url.pathname === '/' ? '/index.html' : url.pathname;
  try { const f = await readFile(path.join('public', p)); res.writeHead(200, { 'content-type': types[path.extname(p)] || 'text/plain' }); res.end(f); }
  catch { res.writeHead(404); res.end('nf'); }
}).listen(8788, () => console.log('demo up'));
