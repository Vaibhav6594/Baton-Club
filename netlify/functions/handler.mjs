// Core API, store injected so it can be tested locally.
import { KINDS, ENDINGS, R, todayIn, addDays, daysBetween, editableKeys, nextSetter, groupNamer, groupOwner } from '../../public/logic.js';
import { createHash, randomBytes } from 'node:crypto';

const id = (n = 8) => randomBytes(n).toString('base64url').slice(0, n + 2);
const hash = t => createHash('sha256').update(t).digest('hex');
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const bad = (msg, status = 400) => json({ error: msg }, status);
const clean = (s, max = 40) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
const int = (v, lo, hi) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };

function validTz(tz) { try { new Intl.DateTimeFormat('en', { timeZone: tz }); return tz; } catch { return 'UTC'; } }

function parseChapter(b, existing) {
  const kind = KINDS.includes(b.kind) ? b.kind : 'count';
  const cadence = kind === 'count' ? 'daily' : kind === 'bingo' ? 'monthly' : (['daily', 'weekly', 'monthly'].includes(b.cadence) ? b.cadence : 'daily');
  const scoring = kind === 'checkin' && b.scoring === 'best' ? 'best' : 'complete';
  const better = kind === 'score' && b.better === 'low' ? 'low' : 'high';
  const proof = (kind === 'checkin' || kind === 'bingo') && b.proof === 'photo' ? 'photo' : 'optional';
  const name = clean(b.name, 30), stake = clean(b.stake || 'Last place buys dinner', 60);
  const unit = kind === 'checkin' || kind === 'bingo' ? 'check-ins' : clean(b.unit || (kind === 'score' ? 'points' : 'reps'), 16);
  const start = kind === 'count' ? int(b.start, 1, 100000) : 1, step = kind === 'count' ? int(b.step, 0, 100000) : 0;
  let buffers = kind === 'pool' || kind === 'bingo' || cadence === 'monthly' ? 0 : int(b.buffers || 0, 0, 31);
  const goal = kind === 'pool' ? int(b.goal, 1, 100000000) : 0;
  const slipFee = int(b.slipFee || 0, 0, 1000), currency = clean(b.currency || '€', 3).replace(/[<>&"'`]/g, '') || '€';
  const nextPicker = ['anyone', 'winner', 'random'].includes(b.nextPicker) ? b.nextPicker : 'anyone';
  let squares = [];
  if (kind === 'bingo') {
    squares = (Array.isArray(b.squares) ? b.squares : String(b.squares || '').split('\n')).map(x => clean(x, 40)).filter(Boolean);
    if (![4, 9, 16].includes(squares.length)) return `A bingo board needs 4, 9 or 16 squares (you have ${squares.length})`;
  }
  if (!name) return 'Give the challenge a name';
  if (start === null || step === null || buffers === null || slipFee === null) return 'Check the numbers';
  if (kind === 'pool' && !goal) return 'Set a goal for the group';
  if (!isDate(b.startDate) || !isDate(b.endDate)) return 'Pick start and end dates';
  const len = daysBetween(b.startDate, b.endDate) + 1;
  if (len < 1 || len > 62) return 'A challenge runs 1 to 62 days';
  const nPeriods = cadence === 'weekly' ? Math.ceil(len / 7) : cadence === 'monthly' ? 1 : len;
  if (buffers && buffers >= nPeriods) return cadence === 'weekly' ? 'Too many skip weeks' : 'Too many rest days';
  for (const c of existing) if (!(b.endDate < c.startDate || b.startDate > c.endDate)) return `Overlaps with ${c.name}`;
  const potAmount = int(b.potAmount || 0, 0, 10000);
  if (potAmount === null) return 'Check the pot amount';
  const potEndings = potAmount ? [...new Set((Array.isArray(b.potEndings) ? b.potEndings : []).filter(k => typeof k === 'string' && Object.hasOwn(ENDINGS, k)))] : [];
  if (potAmount && potEndings.length < 1) return 'Pick at least one way the pot can end';
  return { potAmount, potEndings, id: id(6), kind, cadence, scoring, better, proof, name, unit, stake, start, step, buffers, goal, squares, slipFee, currency, nextPicker, startDate: b.startDate, endDate: b.endDate };
}

// Real image files start with these bytes; anything else is refused.
const looksLikeImage = b => (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) || (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) || (b.length > 11 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP');
const LIMITS = { groupsPerHour: 30, photosPerHour: 120 };

export function createHandler(store, limits = LIMITS) {
  // Per-visitor hourly caps. Only a hash of the address is kept, and only for the current hour.
  async function overLimit(kind, ip, max) {
    if (!ip || !max) return false;
    const key = `rl/${kind}/${hash('baton|' + ip).slice(0, 32)}`, hour = Math.floor(Date.now() / 3600000);
    const cur = await store.get(key, { type: 'json', consistency: 'strong' });
    const n = cur && cur.h === hour ? cur.n : 0;
    if (n >= max) return true;
    await store.setJSON(key, { h: hour, n: n + 1 });
    return false;
  }
  const metaKey = g => `g/${g}/meta`;
  const memKey = (g, m) => `g/${g}/m/${m}`;
  // The group record is read with its version tag and only written back if nobody else changed it meanwhile.
  const getMeta = async g => { const r = await store.getWithMetadata(metaKey(g), { type: 'json', consistency: 'strong' }); if (!r?.data) return null; Object.defineProperty(r.data, '_etag', { value: r.etag, enumerable: false }); return r.data; };
  const saveMeta = async (g, meta) => (await store.setJSON(metaKey(g), meta, meta._etag ? { onlyIfMatch: meta._etag } : undefined))?.modified !== false;
  const clash = () => bad('Someone else just changed the group. Try again.', 409);
  const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const getMember = (g, m) => store.get(memKey(g, m), { type: 'json', consistency: 'strong' });
  async function listMembers(g) {
    const { blobs } = await store.list({ prefix: `g/${g}/m/` });
    const ms = await Promise.all(blobs.map(b => store.get(b.key, { type: 'json', consistency: 'strong' })));
    return ms.filter(Boolean).sort((a, b) => a.joinedAt.localeCompare(b.joinedAt));
  }
  const pub = (m, tz) => ({ id: m.id, name: m.name, joinedAt: m.joinedAt, joinDate: todayIn(tz, new Date(m.joinedAt)), logs: m.logs, landings: m.landings, checkins: m.checkins || {}, votes: m.votes || {}, avatar: m.avatar || null, pot: m.pot || {}, roll: m.roll || {} });
  async function auth(g, body) {
    const m = body.memberId && await getMember(g, clean(body.memberId, 20));
    if (!m || !body.token || m.tokenHash !== hash(String(body.token))) return null;
    return m;
  }
  async function savePhoto(g, dataUrl, old, ip) {
    const m = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(String(dataUrl));
    if (!m) return { error: 'That photo did not work' };
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length > 3_000_000) return { error: 'Photo is too big' };
    if (!looksLikeImage(buf)) return { error: 'That photo did not work' };
    if (await overLimit('p', ip, limits.photosPerHour)) return { error: 'That is a lot of photos. Try again in an hour.' };
    if (old) await store.delete(`g/${g}/p/${old}`);
    const pid = id(10); await store.set(`g/${g}/p/${pid}`, buf); return { pid };
  }
  async function newMember(g, name, tz) {
    const token = randomBytes(18).toString('base64url');
    const m = { id: id(6), name, tokenHash: hash(token), joinedAt: new Date().toISOString(), logs: {}, landings: {}, checkins: {}, votes: {} };
    await store.setJSON(memKey(g, m.id), m);
    return { member: pub(m, tz), token };
  }

  return async function handle(req, ctx) {
    const ip = ctx?.ip || null;
    const url = new URL(req.url);
    const parts = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);
    let body = {};
    if (req.method === 'POST') { try { body = await req.json(); } catch { return bad('Bad request'); } }

    // POST /api/groups  -> create group + first chapter + creator
    if (parts[0] === 'groups' && parts.length === 1 && req.method === 'POST') {
      const gname = clean(body.groupName, 40), you = clean(body.yourName, 24);
      if (!gname || !you) return bad('Group name and your name, please');
      const tz = validTz(body.tz);
      const ch = parseChapter(body.chapter || {}, []);
      if (typeof ch === 'string') return bad(ch);
      if (await overLimit('g', ip, limits.groupsPerHour)) return bad('Too many new groups from here. Try again in an hour.', 429);
      const g = id(8);
      const { member, token } = await newMember(g, you, tz);
      ch.setBy = member.id;
      const meta = { id: g, name: gname, tz, createdAt: new Date().toISOString(), createdBy: member.id, chapters: [ch] };
      await store.setJSON(metaKey(g), meta);
      return json({ group: meta, member, token });
    }
    if (parts[0] !== 'groups' || !parts[1]) return bad('Not found', 404);
    const g = clean(parts[1], 20), action = parts[2] || '';
    const meta = await getMeta(g);
    if (!meta) return bad('This group link does not exist', 404);

    if (action === 'photo' && req.method === 'GET' && parts[3]) {
      const pid = clean(parts[3], 20);
      const data = await store.get(`g/${g}/p/${pid}`, { type: 'arrayBuffer' });
      if (!data) return bad('Not found', 404);
      return new Response(data, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=86400' } });
    }
    if (!action && req.method === 'GET') {
      const members = (await listMembers(g)).map(m => pub(m, meta.tz));
      return json({ group: meta, members, today: todayIn(meta.tz) });
    }
    if (action === 'join' && req.method === 'POST') {
      const name = clean(body.name, 24);
      if (!name) return bad('Your name, please');
      const members = await listMembers(g);
      if (meta.closed) { const o = members.find(m => m.id === groupOwner(meta, members)); return bad(`This group is closed to new people. Ask ${o ? o.name : 'a friend in it'} to open it.`, 403); }
      if (members.length >= 30) return bad('This group is full');
      if (members.some(m => sameName(m.name, name))) return bad('Someone already joined with that name. Add an initial?');
      const res = await newMember(g, name, meta.tz);
      // Two people joining in the same instant: whoever landed second steps back out.
      const after = await listMembers(g), mine = after.findIndex(m => m.id === res.member.id);
      const twin = after.some((m, i) => i < mine && sameName(m.name, name));
      if (mine >= 30 || twin) { await store.delete(memKey(g, res.member.id)); return bad(twin ? 'Someone already joined with that name. Add an initial?' : 'This group is full'); }
      const pc = meta.chapters.find(c => c.id === body.potChapter);
      if (pc && (pc.potEndings || []).includes(body.potVote)) {
        const m = await getMember(g, res.member.id); m.pot = { [pc.id]: { vote: body.potVote, paid: false } };
        await store.setJSON(memKey(g, m.id), m); res.member = pub(m, meta.tz);
      }
      return json(res);
    }
    if (req.method !== 'POST') return bad('Not found', 404);
    const me = await auth(g, body);
    if (!me) return bad('Please open your own link again', 401);
    const today = todayIn(meta.tz), yesterday = addDays(today, -1);

    if (['log', 'landing', 'checkin', 'vote'].includes(action)) {
      const ch = meta.chapters.find(c => c.id === body.chapterId);
      if (!ch) return bad('No such challenge');
      const r = R(ch);
      const key = String(body.period || body.date || '');
      if (!editableKeys(ch, today).has(key)) return bad(r.kind === 'bingo' ? 'The board is closed' : r.cadence === 'weekly' ? 'You can only change this week or last week' : r.cadence === 'monthly' ? 'This challenge is over' : 'You can only change today or yesterday');
      me.logs ||= {}; me.landings ||= {}; me.logs[ch.id] ||= {}; me.landings[ch.id] ||= []; me.checkins ||= {}; me.checkins[ch.id] ||= {}; me.votes ||= {}; me.votes[ch.id] ||= {};
      const usesNumbers = ['count', 'score', 'pool'].includes(r.kind);
      if (action === 'log') {
        if (!usesNumbers) return bad('This challenge uses check-ins');
        if (body.clear) delete me.logs[ch.id][key];
        else {
          const n = Number(body.count);
          if (!Number.isFinite(n) || n < 0 || n > 100000000) return bad('Check the number');
          const v = Math.round(n * 100) / 100;
          if (r.kind === 'count') { const c = Math.round(v); if (c) me.logs[ch.id][key] = c; else delete me.logs[ch.id][key]; }
          else me.logs[ch.id][key] = v;
        }
      } else if (action === 'landing') {
        if (!r.buffers) return bad('This challenge has no rest days');
        const list = me.landings[ch.id].filter(d => d !== key);
        if (body.on) {
          if (list.length >= r.buffers) return bad('None left');
          list.push(key);
        }
        me.landings[ch.id] = list.sort();
      } else if (action === 'checkin') {
        if (usesNumbers) return bad('This challenge uses numbers');
        const old = me.checkins[ch.id][key];
        if (body.remove) {
          if (old?.photo) await store.delete(`g/${g}/p/${old.photo}`);
          delete me.checkins[ch.id][key];
        } else {
          const note = String(body.note ?? '').trim().slice(0, 280);
          let photo = old?.photo || null;
          if (body.photo) {
            const res = await savePhoto(g, body.photo, photo, ip);
            if (res.error) return bad(res.error);
            photo = res.pid;
          } else if (body.dropPhoto && photo) { await store.delete(`g/${g}/p/${photo}`); photo = null; }
          if (r.proof === 'photo' && !photo) return bad('This one needs a photo');
          me.checkins[ch.id][key] = { at: old?.at || new Date().toISOString(), note, photo };
        }
      } else if (action === 'vote') {
        const target = clean(body.targetId, 20);
        if (body.fav !== undefined) {
          if (!(r.kind === 'checkin' && r.scoring === 'best')) return bad('No favourites in this one');
          if (body.fav === null) delete me.votes[ch.id]['fav|' + key];
          else {
            if (!target || target === me.id) return bad('You cannot pick your own');
            const t = await getMember(g, target);
            if (!t?.checkins?.[ch.id]?.[key]) return bad('Nothing to pick yet');
            me.votes[ch.id]['fav|' + key] = target;
          }
        } else {
          if (!target || target === me.id) return bad('You cannot vote on your own');
          if (!(await getMember(g, target))) return bad('That friend is not in the group');
          const k = target + '|' + key;
          if (body.vote === 'yes' || body.vote === 'no') me.votes[ch.id][k] = body.vote; else delete me.votes[ch.id][k];
        }
      }
      await store.setJSON(memKey(g, me.id), me);
      return json({ member: pub(me, meta.tz) });
    }
    if (action === 'roll') {
      const ch = meta.chapters.find(c => c.id === body.chapterId);
      if (!ch) return bad('No such challenge');
      if (today <= ch.endDate) return bad('You vote once the challenge is over');
      if (![null, 'dinner', 'roll'].includes(body.vote)) return bad('Not one of the options');
      me.roll ||= {}; if (body.vote === null) delete me.roll[ch.id]; else me.roll[ch.id] = body.vote;
      await store.setJSON(memKey(g, me.id), me);
      return json({ member: pub(me, meta.tz) });
    }
    if (action === 'pot') {
      const ch = meta.chapters.find(c => c.id === body.chapterId);
      if (!ch || !ch.potAmount) return bad('This challenge has no pot');
      me.pot ||= {}; const cur = me.pot[ch.id] || { vote: null, paid: false };
      if (body.vote !== undefined) {
        if (body.vote === null) { if (cur.paid) return bad('You already paid in'); delete me.pot[ch.id]; }
        else { if (!ch.potEndings.includes(body.vote)) return bad('Not one of the options'); if (today > ch.endDate) return bad('Voting is closed'); me.pot[ch.id] = { ...cur, vote: body.vote }; }
      }
      if (body.paid !== undefined) { if (!me.pot[ch.id] && ch.potEndings.length === 1) me.pot[ch.id] = { vote: ch.potEndings[0], paid: false }; if (!me.pot[ch.id]) return bad('Pick an ending first to join the pot'); me.pot[ch.id].paid = !!body.paid; }
      await store.setJSON(memKey(g, me.id), me);
      return json({ member: pub(me, meta.tz) });
    }
    if (action === 'avatar') {
      if (body.remove) { if (me.avatar) await store.delete(`g/${g}/p/${me.avatar}`); me.avatar = null; }
      else { const res = await savePhoto(g, body.photo, me.avatar, ip); if (res.error) return bad(res.error); me.avatar = res.pid; }
      await store.setJSON(memKey(g, me.id), me);
      return json({ member: pub(me, meta.tz) });
    }
    if (action === 'groupname') {
      const name = clean(body.name, 40); if (!name) return bad('A group name, please');
      const members = (await listMembers(g)).map(m => pub(m, meta.tz));
      if (groupNamer(meta, members, today) !== me.id) return bad('Only the person who set this challenge can rename the group', 403);
      meta.name = name; if (!(await saveMeta(g, meta))) return clash();
      return json({ group: { id: meta.id, name: meta.name } });
    }
    if (action === 'remove' || action === 'lock') {
      // Only the person who made the group can remove someone or close it to new people.
      const members = await listMembers(g);
      if (groupOwner(meta, members) !== me.id) return bad('Only the person who made the group can do that', 403);
      if (action === 'lock') meta.closed = !!body.closed;
      else {
        const t = members.find(m => m.id === clean(body.targetId, 20));
        if (!t) return bad('That friend is not in the group');
        if (t.id === me.id) return bad('You cannot remove yourself');
        const pids = [t.avatar, ...Object.values(t.checkins || {}).flatMap(c => Object.values(c).map(x => x?.photo))].filter(Boolean);
        await Promise.all(pids.map(p => store.delete(`g/${g}/p/${p}`)));
        await store.delete(memKey(g, t.id));
        // Their votes go with them, and so do votes other friends cast on their posts.
        for (const m of members) {
          if (m.id === t.id) continue; let changed = false;
          for (const v of Object.values(m.votes || {})) for (const k of Object.keys(v)) if (k.startsWith(t.id + '|') || v[k] === t.id) { delete v[k]; changed = true; }
          if (changed) await store.setJSON(memKey(g, m.id), m);
        }
        meta.closed = true; // otherwise they could walk straight back in with the invite link
      }
      if (!(await saveMeta(g, meta))) return clash();
      return json({ group: { id: meta.id, closed: !!meta.closed }, members: (await listMembers(g)).map(m => pub(m, meta.tz)) });
    }
    if (action === 'resetlink') {
      // A fresh personal link; the old one stops working everywhere.
      const token = randomBytes(18).toString('base64url');
      me.tokenHash = hash(token); await store.setJSON(memKey(g, me.id), me);
      return json({ member: pub(me, meta.tz), token });
    }
    if (action === 'rename') {
      const name = clean(body.name, 24); if (!name) return bad('Your name, please');
      if ((await listMembers(g)).some(m => m.id !== me.id && sameName(m.name, name))) return bad('Someone in the group already has that name. Add an initial?');
      me.name = name; await store.setJSON(memKey(g, me.id), me);
      return json({ member: pub(me, meta.tz) });
    }
    if (action === 'chapter') {
      // Add the next challenge (only once nothing is upcoming), or edit one that hasn't started yet.
      const upcoming = meta.chapters.filter(c => c.startDate > today);
      if (body.editId) {
        const idx = meta.chapters.findIndex(c => c.id === body.editId);
        if (idx < 0) return bad('No such challenge');
        if (meta.chapters[idx].startDate <= today) return bad('It has already started');
        if (meta.chapters[idx].setBy && meta.chapters[idx].setBy !== me.id && R(meta.chapters[idx - 1] || {}).nextPicker !== 'anyone') return bad('Only the person who set it can change it');
        const ch = parseChapter(body.chapter || {}, meta.chapters.filter((_, i) => i !== idx));
        if (typeof ch === 'string') return bad(ch);
        ch.id = meta.chapters[idx].id; ch.setBy = meta.chapters[idx].setBy; meta.chapters[idx] = ch;
      } else {
        if (upcoming.length) return bad('The next challenge is already set');
        const members = (await listMembers(g)).map(m => pub(m, meta.tz));
        const who = nextSetter(meta.chapters, members, today);
        if (who.pending) return bad('The winner picks the next one once this one ends');
        if (who.id && who.id !== me.id) return bad(`${who.name} picks the next one`);
        const ch = parseChapter(body.chapter || {}, meta.chapters);
        if (typeof ch === 'string') return bad(ch);
        if (ch.endDate < today) return bad('That challenge is already over');
        ch.setBy = me.id;
        meta.chapters.push(ch);
      }
      if (!(await saveMeta(g, meta))) return clash();
      return json({ group: meta });
    }
    return bad('Not found', 404);
  };
}
