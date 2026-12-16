// Reset link, taken names, cleaned inputs, and (locally) two saves at the same moment.
import assert from 'node:assert/strict';
const LOCAL = !process.env.BASE, B = (process.env.BASE || 'http://localhost:8787') + '/api/';
const post = async (p, b) => { const r = await fetch(B + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return { status: r.status, ...(await r.json()) }; };
const today = new Date().toISOString().slice(0, 10);
const chapter = { kind: 'count', name: 'Squats', start: 10, step: 0, startDate: today, endDate: today, currency: '<x>', slipFee: 1 };

let r = await post('groups', { groupName: 'Claude test low (ignore)', yourName: 'A', tz: 'UTC', chapter });
assert.equal(r.status, 200, JSON.stringify(r)); const g = r.group.id, ch = r.group.chapters[0].id, a = { memberId: r.member.id, token: r.token };
assert.equal(r.group.chapters[0].currency, 'x');
r = await post(`groups/${g}/join`, { name: 'Meera' }); const m = { memberId: r.member.id, token: r.token };

// a name someone else has is refused, your own name in another case is fine
r = await post(`groups/${g}/rename`, { ...a, name: ' meera ' }); assert.equal(r.status, 400);
r = await post(`groups/${g}/rename`, { ...a, name: 'a' }); assert.equal(r.status, 200);

// a new personal link: the old one stops working
r = await post(`groups/${g}/resetlink`, m); assert.equal(r.status, 200); assert.ok(r.token && r.token !== m.token); assert.ok(!('tokenHash' in r.member));
const m2 = { memberId: m.memberId, token: r.token };
r = await post(`groups/${g}/log`, { ...m, chapterId: ch, date: today, count: 5 }); assert.equal(r.status, 401);
r = await post(`groups/${g}/log`, { ...m2, chapterId: ch, date: today, count: 5 }); assert.equal(r.status, 200);

// pot endings must be one of the real four
r = await post('groups', { groupName: 'Claude test low 2 (ignore)', yourName: 'A', tz: 'UTC', chapter: { ...chapter, potAmount: 5, potEndings: ['constructor', '__proto__', 'toString'] } });
assert.equal(r.status, 400);

if (LOCAL) { // a slow in-memory store, so two requests really overlap
  const { createHandler } = await import('../netlify/functions/handler.mjs');
  const mem = new Map(), tags = new Map(); let v = 0; const nap = () => new Promise(r => setTimeout(r, 5));
  const put = (k, val, o) => { if (o?.onlyIfMatch && tags.get(k) !== o.onlyIfMatch) return { modified: false }; mem.set(k, val); tags.set(k, 'v' + (++v)); return { modified: true }; };
  const store = {
    async get(k, o) { await nap(); const x = mem.get(k); return x === undefined ? null : o?.type === 'json' ? JSON.parse(x) : x; },
    async getWithMetadata(k, o) { const data = await this.get(k, o); return data === null ? null : { data, etag: tags.get(k) }; },
    async set(k, x, o) { await nap(); return put(k, x, o); }, async setJSON(k, x, o) { await nap(); return put(k, JSON.stringify(x), o); },
    async delete(k) { mem.delete(k); }, async list({ prefix }) { await nap(); return { blobs: [...mem.keys()].filter(k => k.startsWith(prefix)).map(key => ({ key })) }; },
  };
  const h = createHandler(store), call = async (p, b) => { const res = await h(new Request('http://x/api/' + p, { method: 'POST', body: JSON.stringify(b) })); return { status: res.status, ...(await res.json()) }; };
  r = await call('groups', { groupName: 'G', yourName: 'A', tz: 'UTC', chapter }); const G = r.group.id, A = { memberId: r.member.id, token: r.token };
  let two = await Promise.all([call(`groups/${G}/groupname`, { ...A, name: 'One' }), call(`groups/${G}/lock`, { ...A, closed: true })]);
  assert.deepEqual(two.map(x => x.status).sort(), [200, 409]);
  r = await call(`groups/${G}/lock`, { ...A, closed: false }); assert.equal(r.status, 200);
  two = await Promise.all([call(`groups/${G}/join`, { name: 'Twin' }), call(`groups/${G}/join`, { name: 'twin' })]);
  assert.deepEqual(two.map(x => x.status).sort(), [200, 400]);
  assert.equal([...mem.keys()].filter(k => k.startsWith(`g/${G}/m/`)).length, 2);
  console.log('same-moment saves ok');
}
console.log('low ok');
