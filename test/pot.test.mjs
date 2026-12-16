// The setter picks one ending for the pot: everyone in the group is in, nobody votes, anyone can mark paid.
import assert from 'node:assert/strict';
import { potState, todayIn, addDays } from '../public/logic.js';
const B = (process.env.BASE || 'http://localhost:8787') + '/api/';
const post = async (p, b) => { const r = await fetch(B + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return { status: r.status, ...(await r.json()) }; };
const get = async p => (await fetch(B + p)).json();
const tz = 'Europe/Berlin', today = todayIn(tz);
const ch = { kind: 'count', name: 'Squats', unit: 'squats', start: 10, step: 10, startDate: today, endDate: addDays(today, 13), stake: 'Bragging rights', potAmount: 20, potEndings: ['split'] };
let r = await post('groups', { groupName: 'Claude test pot (ignore)', yourName: 'A', tz, chapter: ch });
assert.ok(r.group, JSON.stringify(r)); const g = r.group.id, a = { memberId: r.member.id, token: r.token };
r = await post(`groups/${g}/join`, { name: 'B' }); assert.ok(r.member, JSON.stringify(r)); const b = { memberId: r.member.id, token: r.token };
let d = await get(`groups/${g}`); const c = d.group.chapters[0];
let pv = potState(c, d.members, today);
assert.equal(pv.fixed, true); assert.equal(pv.ending, 'split'); assert.equal(pv.inn.length, 2); assert.equal(pv.total, 40);
r = await post(`groups/${g}/pot`, { ...b, chapterId: c.id, paid: true }); assert.ok(r.member, JSON.stringify(r));
d = await get(`groups/${g}`); pv = potState(d.group.chapters[0], d.members, today);
assert.equal(pv.paid.length, 1); assert.equal(pv.paid[0].name, 'B');
console.log('pot ok', g); if (process.env.SHOW) console.log(JSON.stringify({ g, b }));
