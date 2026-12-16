import assert from 'node:assert/strict';
import { memberStats, dinnerOutcome, potFor, peak, todayIn, addDays } from '../public/logic.js';
const B = (process.env.BASE || 'http://localhost:8787') + '/api/';
const post = async (p, b) => { const r = await fetch(B + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return { status: r.status, ...(await r.json()) }; };
const get = async p => (await fetch(B + p)).json();

// logic: Jan ramp
const jan = { id: 'j', start: 10, step: 10, buffers: 4, startDate: '2027-01-01', endDate: '2027-01-31' };
assert.deepEqual(peak(jan), { peak: 270, total: 3780, rampDays: 27 });
// member: did days 1..3 fully, landing day 4, missed day 5 partially, today day 6
const m = { id: 'a', name: 'A', logs: { j: { '2027-01-01': 10, '2027-01-02': 20, '2027-01-03': 30, '2027-01-05': 10, '2027-01-06': 50 } }, landings: { j: ['2027-01-04'] } };
let s = memberStats(jan, m, '2027-01-06');
assert.equal(s.days[3].landing, true);
assert.equal(s.days[4].target, 40); // ramp paused on landing
assert.equal(s.missed, 1); assert.equal(s.streak, 1); assert.equal(s.total, 120); assert.equal(s.landingsLeft, 3);
assert.equal(s.days[5].target, 50); assert.equal(s.days[5].met, true);
const perfect = { id: 'b', name: 'B', logs: { j: Object.fromEntries([...Array(6)].map((_, i) => [addDays('2027-01-01', i), (i + 1) * 10])) }, landings: {} };
let o = dinnerOutcome(jan, [m, perfect], '2027-01-06');
assert.equal(o.owes.name, 'A');
o = dinnerOutcome(jan, [perfect], '2027-01-06'); assert.equal(o.owes, null); assert.equal(o.rolledOver, true);
// pot: Jan rolled over (only perfect member, check at end needs full logs) -> Feb pot
const fullB = { id: 'b', name: 'B', logs: { j: {} }, landings: { j: ['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04'] } };
let n = 0; for (let d = '2027-01-05'; d <= '2027-01-31'; d = addDays(d, 1)) fullB.logs.j[d] = 10 * ++n;
const feb = { id: 'f', start: 10, step: 10, buffers: 4, startDate: '2027-02-01', endDate: '2027-02-28' };
assert.equal(potFor([jan, feb], [fullB], feb), 2);
assert.equal(potFor([jan, feb], [fullB, m], feb), 1);
console.log('logic ok');

// API: group whose challenge started 1 Dec (like the real push-ups)
const tz = 'Asia/Kolkata', today = todayIn(tz);
const ch = { name: 'Push-ups', unit: 'push-ups', start: 10, step: 10, buffers: 4, startDate: '2026-12-01', endDate: '2026-12-31', stake: 'Last place buys dinner' };
let r = await post('groups', { groupName: 'Claude test (ignore)', yourName: 'Vaibhav', tz, chapter: ch });
assert.equal(r.status, 200, JSON.stringify(r)); const g = r.group.id, me = { memberId: r.member.id, token: r.token };
r = await post(`groups/${g}/join`, { name: 'vaibhav' }); assert.equal(r.status, 400);
r = await post(`groups/${g}/join`, { name: 'Meera' }); const meera = { memberId: r.member.id, token: r.token };
r = await post(`groups/${g}/log`, { ...me, chapterId: r.member && (await get('groups/' + g)).group.chapters[0].id, date: today, count: 85 });
assert.equal(r.status, 200, JSON.stringify(r));
const chId = (await get('groups/' + g)).group.chapters[0].id;
r = await post(`groups/${g}/log`, { ...me, chapterId: chId, date: addDays(today, -3), count: 85 }); assert.equal(r.status, 400);
r = await post(`groups/${g}/log`, { ...meera, token: 'wrong', chapterId: chId, date: today, count: 5 }); assert.equal(r.status, 401);
r = await post(`groups/${g}/landing`, { ...meera, chapterId: chId, date: today, on: true }); assert.equal(r.status, 200);
r = await post(`groups/${g}/landing`, { ...meera, chapterId: chId, date: addDays(today, -1), on: true }); assert.equal(r.status, 200);
// next chapter: Jan squats; second one should be refused while Jan is upcoming
r = await post(`groups/${g}/chapter`, { ...me, chapter: { ...ch, name: 'Squats', unit: 'squats', startDate: '2027-01-01', endDate: '2027-01-31' } }); assert.equal(r.status, 200, JSON.stringify(r));
r = await post(`groups/${g}/chapter`, { ...me, chapter: { ...ch, name: 'Planks', startDate: '2027-02-01', endDate: '2027-02-28' } }); assert.equal(r.status, 400);
r = await post(`groups/${g}/chapter`, { ...me, chapter: { ...ch, name: 'Overlap', startDate: '2026-12-20', endDate: '2027-01-05' } }); assert.equal(r.status, 400);
const full = await get('groups/' + g);
assert.equal(full.members.length, 2); assert.ok(!('tokenHash' in full.members[0]));
console.log('api ok', g, today);
import { writeFileSync } from 'node:fs'; writeFileSync('/tmp/ids.json', JSON.stringify({ g, me, meera }));
