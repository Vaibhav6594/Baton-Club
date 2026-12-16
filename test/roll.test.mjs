// Everyone made it: the group votes dinner now or roll over. Most taps wins; no votes or a tie rolls over.
import assert from 'node:assert/strict';
import { outcome, potFor, todayIn, addDays } from '../public/logic.js';
const B = (process.env.BASE || 'http://localhost:8787') + '/api/';
const post = async (p, b) => { const r = await fetch(B + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return { status: r.status, ...(await r.json()) }; };
const get = async p => (await fetch(B + p)).json();
const tz = 'Europe/Berlin', today = todayIn(tz), y = addDays(today, -1);
const ch = { kind: 'count', name: 'One day', unit: 'reps', start: 10, step: 10, startDate: y, endDate: y, stake: 'Last place buys dinner' };
let r = await post('groups', { groupName: 'Claude test roll (ignore)', yourName: 'A', tz, chapter: ch });
const g = r.group.id, a = { memberId: r.member.id, token: r.token }, cid = r.group.chapters[0].id;
r = await post(`groups/${g}/log`, { ...a, chapterId: cid, date: y, count: 10 }); assert.ok(r.member, JSON.stringify(r));
let d = await get(`groups/${g}`); let c = d.group.chapters[0];
let o = outcome(c, d.members, c.endDate); assert.equal(o.allMade, true); assert.equal(o.rolledOver, true);
r = await post(`groups/${g}/roll`, { ...a, chapterId: cid, vote: 'dinner' }); assert.ok(r.member, JSON.stringify(r));
d = await get(`groups/${g}`); c = d.group.chapters[0];
o = outcome(c, d.members, c.endDate); assert.equal(o.rolledOver, false); assert.equal(o.groupDinner, true);
const next = { ...c, id: 'n', startDate: today, endDate: addDays(today, 5) };
assert.equal(potFor([c, next], d.members, next), 1);
r = await post(`groups/${g}/roll`, { ...a, chapterId: cid, vote: 'roll' }); d = await get(`groups/${g}`);
assert.equal(potFor([d.group.chapters[0], next], d.members, next), 2);
console.log('roll ok', g, JSON.stringify(a));
// A tie goes to the setter's pick.
{
  r = await post(`groups/${g}/join`, { name: 'B' }); const b = { memberId: r.member.id, token: r.token };
  await post(`groups/${g}/roll`, { ...a, chapterId: cid, vote: 'dinner' }); await post(`groups/${g}/roll`, { ...b, chapterId: cid, vote: 'roll' });
  d = await get(`groups/${g}`); o = outcome(d.group.chapters[0], d.members, d.group.chapters[0].endDate);
  assert.equal(o.groupDinner, true, 'tie -> setter A picked dinner');
  console.log('tie ok');
}
