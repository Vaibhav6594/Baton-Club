// Removing a member, closing the group, photo checks and (locally) the hourly caps.
import assert from 'node:assert/strict';
const LOCAL = !process.env.BASE, B = (process.env.BASE || 'http://localhost:8787') + '/api/';
const post = async (p, b, h = {}) => { const r = await fetch(B + p, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(b) }); return { status: r.status, ...(await r.json()) }; };
const get = async p => (await fetch(B + p)).json();
const today = new Date().toISOString().slice(0, 10);
const chapter = { kind: 'checkin', name: 'Cook something', startDate: today, endDate: today };
const jpg = 'data:image/jpeg;base64,' + Buffer.from([0xff, 0xd8, 0xff, 0xd9]).toString('base64');

let r = await post('groups', { groupName: 'Claude test remove (ignore)', yourName: 'A', tz: 'UTC', chapter });
assert.equal(r.status, 200, JSON.stringify(r)); const g = r.group.id, ch = r.group.chapters[0].id, a = { memberId: r.member.id, token: r.token };
r = await post(`groups/${g}/join`, { name: 'B' }); const b = { memberId: r.member.id, token: r.token };
r = await post(`groups/${g}/join`, { name: 'Stranger' }); const s = { memberId: r.member.id, token: r.token };

// a file that is not an image is refused
r = await post(`groups/${g}/avatar`, { ...s, photo: 'data:image/png;base64,' + Buffer.from('<html>hello</html>').toString('base64') }); assert.equal(r.status, 400);
r = await post(`groups/${g}/checkin`, { ...s, chapterId: ch, date: today, note: 'hi', photo: jpg }); assert.equal(r.status, 200, JSON.stringify(r));
const pid = r.member.checkins[ch][today].photo; assert.ok(pid);
r = await post(`groups/${g}/vote`, { ...b, chapterId: ch, date: today, targetId: s.memberId, vote: 'no' }); assert.equal(r.status, 200);
r = await post(`groups/${g}/vote`, { ...s, chapterId: ch, date: today, targetId: 'nobody', vote: 'no' }); assert.equal(r.status, 400);

// only the person who made the group can remove or close
r = await post(`groups/${g}/remove`, { ...b, targetId: s.memberId }); assert.equal(r.status, 403);
r = await post(`groups/${g}/lock`, { ...s, closed: true }); assert.equal(r.status, 403);
r = await post(`groups/${g}/remove`, { ...a, targetId: a.memberId }); assert.equal(r.status, 400);
r = await post(`groups/${g}/remove`, { ...a, targetId: s.memberId }); assert.equal(r.status, 200, JSON.stringify(r));
assert.equal(r.members.length, 2); assert.equal(r.group.closed, true);

const full = await get(`groups/${g}`);
assert.ok(!full.members.some(m => m.id === s.memberId));
assert.deepEqual(full.members.find(m => m.id === b.memberId).votes[ch] || {}, {});
assert.equal((await fetch(B + `groups/${g}/photo/${pid}`)).status, 404);
r = await post(`groups/${g}/log`, { ...s, chapterId: ch, date: today, count: 1 }); assert.equal(r.status, 401);
r = await post(`groups/${g}/join`, { name: 'Stranger again' }); assert.equal(r.status, 403);
r = await post(`groups/${g}/lock`, { ...a, closed: false }); assert.equal(r.status, 200);
r = await post(`groups/${g}/join`, { name: 'C' }); assert.equal(r.status, 200);

if (LOCAL) { // the test server allows 3 groups and 3 photos an hour per address
  const ip = { 'x-test-ip': '203.0.113.' + Math.floor(Math.random() * 250) };
  let last, me;
  for (let i = 0; i < 4; i++) { last = await post('groups', { groupName: 'Cap ' + i, yourName: 'A', tz: 'UTC', chapter }, ip); if (i === 0) me = { g: last.group.id, memberId: last.member.id, token: last.token }; }
  assert.equal(last.status, 429);
  for (let i = 0; i < 4; i++) last = await post(`groups/${me.g}/avatar`, { memberId: me.memberId, token: me.token, photo: jpg }, ip);
  assert.equal(last.status, 400); assert.match(last.error, /lot of photos/);
  console.log('caps ok');
}
console.log('remove ok');
