import assert from 'node:assert/strict';
import { memberStats, standings, dinnerOutcome, periods, todayIn, addDays } from '../public/logic.js';
const B = (process.env.BASE || 'http://localhost:8787') + '/api/';
const post = async (p, b) => { const r = await fetch(B + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return { status: r.status, ...(await r.json()) }; };
const get = async p => (await fetch(B + p)).json();
// logic: weekly periods
const wk = { id: 'w', kind: 'checkin', cadence: 'weekly', buffers: 1, startDate: '2027-01-01', endDate: '2027-01-31', start: 1, step: 0 };
const ps = periods(wk); assert.equal(ps.length, 5); assert.deepEqual([ps[4].start, ps[4].end], ['2027-01-29', '2027-01-31']);
const a = { id: 'a', name: 'A', checkins: { w: { w1: { at: 'x' }, w2: { at: 'x' } } }, landings: {}, votes: {} };
const b = { id: 'b', name: 'B', checkins: { w: { w1: { at: 'x' } } }, landings: { w: ['w2'] }, votes: { w: { 'a|w2': 'no' } } };
let sa = memberStats(wk, a, '2027-01-16', [a, b]);
assert.equal(sa.total, 1); assert.equal(sa.missed, 1); // w2 voted down by B (1 no vs 0 yes)
let sb = memberStats(wk, b, '2027-01-16', [a, b]);
assert.equal(sb.total, 1); assert.equal(sb.missed, 0); assert.equal(sb.landingsLeft, 0);
assert.equal(dinnerOutcome(wk, [a, b], '2027-01-16').owes.name, 'A');
console.log('logic ok');
// API: daily check-in group started today
const tz = 'Europe/Berlin', today = todayIn(tz);
let r = await post('groups', { groupName: 'Claude test checkins (ignore)', yourName: 'V', tz, chapter: { kind: 'checkin', cadence: 'daily', name: 'Read', buffers: 2, startDate: addDays(today, -1), endDate: addDays(today, 20) } });
assert.equal(r.status, 200, JSON.stringify(r));
const g = r.group.id, me = { memberId: r.member.id, token: r.token }, ch = r.group.chapters[0].id;
assert.equal(r.group.chapters[0].kind, 'checkin');
r = await post(`groups/${g}/join`, { name: 'M' }); const m = { memberId: r.member.id, token: r.token };
const px = 'data:image/jpeg;base64,' + Buffer.from([0xff, 0xd8, 0xff, 0xd9]).toString('base64');
r = await post(`groups/${g}/checkin`, { ...me, chapterId: ch, period: today, note: 'chapter 3', photo: px }); assert.equal(r.status, 200, JSON.stringify(r));
const pid = r.member.checkins[ch][today].photo; assert.ok(pid);
const img = await fetch(B + `groups/${g}/photo/${pid}`); assert.equal(img.status, 200); assert.equal((await img.arrayBuffer()).byteLength, 4);
r = await post(`groups/${g}/log`, { ...me, chapterId: ch, date: today, count: 5 }); assert.equal(r.status, 400);
r = await post(`groups/${g}/checkin`, { ...me, chapterId: ch, period: addDays(today, -3), note: 'x' }); assert.equal(r.status, 400);
r = await post(`groups/${g}/vote`, { ...me, chapterId: ch, period: today, targetId: me.memberId, vote: 'no' }); assert.equal(r.status, 400);
r = await post(`groups/${g}/vote`, { ...m, chapterId: ch, period: today, targetId: me.memberId, vote: 'no' }); assert.equal(r.status, 200);
r = await post(`groups/${g}/landing`, { ...m, chapterId: ch, period: addDays(today, -1), on: true }); assert.equal(r.status, 200);
const full = await get('groups/' + g);
const meS = memberStats(full.group.chapters[0], { ...full.members[0], joinDate: addDays(today, -1) }, today, full.members);
assert.equal(meS.todayRow.votes.no, 1); assert.equal(meS.todayRow.met, false);
r = await post(`groups/${g}/checkin`, { ...me, chapterId: ch, period: today, remove: true }); assert.equal(r.status, 200);
assert.equal((await fetch(B + `groups/${g}/photo/${pid}`)).status, 404);
console.log('checkin api ok', g);
import { writeFileSync } from 'node:fs'; writeFileSync('/tmp/ci.json', JSON.stringify({ g, me, m, ch }));
