// Baton rule engine. A challenge (chapter) is only parameters; everything here
// turns those parameters plus what members logged into stats, standings and outcomes.
// Shared by the page and the server.

export const KINDS = ['count', 'checkin', 'score', 'pool', 'bingo'];
export const DEFAULTS = {
  kind: 'count', cadence: 'daily', scoring: 'complete', better: 'high', proof: 'optional',
  start: 10, step: 10, buffers: 0, goal: 0, unit: 'reps', squares: [],
  stake: 'Last place buys dinner', slipFee: 0, currency: '€', nextPicker: 'anyone',
};
export const R = ch => ({ ...DEFAULTS, ...ch, cadence: ch.kind === 'count' || !ch.kind ? 'daily' : (ch.cadence || 'daily') });

export function todayIn(tz, now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
export function addDays(iso, n) {
  const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function daysBetween(a, b) { return Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 86400000); }
export function chapterDays(ch) { const out = []; for (let d = ch.startDate; d <= ch.endDate; d = addDays(d, 1)) out.push(d); return out; }
export function currentChapter(chapters, today) {
  const sorted = [...chapters].sort((a, b) => a.startDate.localeCompare(b.startDate));
  return sorted.find(c => c.startDate <= today && today <= c.endDate)
    || sorted.find(c => c.startDate > today)
    || sorted[sorted.length - 1] || null;
}
export const isCheckin = ch => R(ch).kind === 'checkin';
export const isBest = ch => R(ch).kind === 'checkin' && R(ch).scoring === 'best';
export const usesPeriods = ch => R(ch).kind !== 'bingo';

// Periods: days, weeks counted from the start date, or the whole run for monthly.
export function periods(ch) {
  const r = R(ch);
  if (r.kind === 'bingo') return [{ key: 'all', n: 1, start: ch.startDate, end: ch.endDate }];
  if (r.cadence === 'monthly') return [{ key: 'm1', n: 1, start: ch.startDate, end: ch.endDate }];
  if (r.cadence === 'weekly') {
    const out = []; let i = 1;
    for (let d = ch.startDate; d <= ch.endDate; d = addDays(d, 7), i++) {
      const e = addDays(d, 6); out.push({ key: 'w' + i, n: i, start: d, end: e < ch.endDate ? e : ch.endDate });
    }
    return out;
  }
  return chapterDays(ch).map((d, i) => ({ key: d, n: i + 1, start: d, end: d }));
}
export function periodOf(ch, date) { return periods(ch).find(p => p.start <= date && date <= p.end) || null; }
export const periodWord = ch => ({ daily: 'day', weekly: 'week', monthly: 'month' }[R(ch).cadence]);
export const restWord = ch => R(ch).cadence === 'weekly' ? 'skip week' : 'rest day';

// Periods a member may change on `today`: the current one and the one before.
export function editableKeys(ch, today) {
  const r = R(ch), keys = new Set();
  if (r.kind === 'bingo') {
    if (today >= ch.startDate && today <= addDays(ch.endDate, 1)) r.squares.forEach((_, i) => keys.add('b' + i));
    return keys;
  }
  const ps = periods(ch);
  const cur = periodOf(ch, today), prevDay = periodOf(ch, addDays(today, -1));
  if (cur) { keys.add(cur.key); const i = ps.findIndex(p => p.key === cur.key); if (i > 0 && r.cadence !== 'daily') keys.add(ps[i - 1].key); }
  if (prevDay) keys.add(prevDay.key);
  return keys;
}

// Yes/no votes on someone's check-in. It counts unless more friends say no than yes.
export function votesFor(ch, targetId, key, members) {
  let yes = 0, no = 0; const k = targetId + '|' + key;
  for (const m of members) {
    if (m.id === targetId) continue;
    const v = m.votes && m.votes[ch.id] && m.votes[ch.id][k];
    if (v === 'yes') yes++; else if (v === 'no') no++;
  }
  return { yes, no, counts: no <= yes };
}
// Favourite votes (best entry wins): each friend picks one entry per period.
export function favsFor(ch, targetId, key, members) {
  let n = 0;
  for (const m of members) if (m.id !== targetId && m.votes?.[ch.id]?.['fav|' + key] === targetId) n++;
  return n;
}

const base = (ch, m) => ({ id: m.id, name: m.name, avatar: m.avatar || null, total: 0, streak: 0, best: 0, missed: 0, landingsUsed: 0, wins: 0, favs: 0, logged: 0, days: [] });

export function memberStats(ch, member, today, members = []) {
  const r = R(ch);
  const s = base(ch, member);
  const logs = member.logs?.[ch.id] || {};
  const cis = member.checkins?.[ch.id] || {};
  const landings = new Set(member.landings?.[ch.id] || []);
  const bump = ok => { if (ok) { s.streak++; s.best = Math.max(s.best, s.streak); } else s.streak = 0; };

  if (r.kind === 'bingo') {
    const n = r.squares.length, side = Math.round(Math.sqrt(n)) || 1;
    const done = r.squares.map((t, i) => { const c = cis['b' + i]; return !!c && votesFor(ch, member.id, 'b' + i, members).counts; });
    s.squares = r.squares.map((t, i) => ({ i, text: t, checkin: cis['b' + i] || null, done: done[i], votes: cis['b' + i] ? votesFor(ch, member.id, 'b' + i, members) : null }));
    let lines = 0;
    for (let i = 0; i < side; i++) {
      if ([...Array(side)].every((_, j) => done[i * side + j])) lines++;
      if ([...Array(side)].every((_, j) => done[j * side + i])) lines++;
    }
    if ([...Array(side)].every((_, j) => done[j * side + j])) lines++;
    if ([...Array(side)].every((_, j) => done[j * side + side - 1 - j])) lines++;
    s.total = done.filter(Boolean).length; s.lines = lines; s.full = s.total === n;
    s.landingsLeft = 0;
    return s;
  }

  let n = 0;
  for (const p of periods(ch)) {
    const row = { ...p, date: p.key };
    if (p.start > today) {
      n++; if (r.kind === 'count') row.target = r.start + r.step * (n - 1);
      row.future = true; s.days.push(row); continue;
    }
    const current = p.start <= today && today <= p.end;
    row.today = current;
    if (member.joinDate && p.end < member.joinDate) {
      n++; if (r.kind === 'count') row.target = r.start + r.step * (n - 1);
      row.before = true; s.days.push(row); continue;
    }
    if (landings.has(p.key)) {
      s.landingsUsed++; row.landing = true; s.days.push(row);
      if (!current) bump(true);
      if (r.kind === 'count') { row.target = 0; row.count = logs[p.key] || 0; s.total += row.count; }
      continue;
    }
    n++;
    if (r.kind === 'count') {
      row.target = r.start + r.step * (n - 1); row.count = logs[p.key] || 0; row.met = row.count >= row.target;
      s.total += row.count;
      if (!current) { bump(row.met); if (!row.met) s.missed++; } else if (row.met) bump(true);
    } else if (r.kind === 'checkin') {
      const ci = cis[p.key] || null; row.checkin = ci;
      if (r.scoring === 'best') {
        row.favs = ci ? favsFor(ch, member.id, p.key, members) : 0; s.favs += row.favs;
        row.met = !!ci;
        if (ci && !current) {
          const top = Math.max(0, ...members.map(o => (o.checkins?.[ch.id]?.[p.key] ? favsFor(ch, o.id, p.key, members) : 0)));
          row.won = top > 0 && row.favs === top; if (row.won) s.wins++;
        }
      } else {
        row.votes = ci ? votesFor(ch, member.id, p.key, members) : null;
        row.met = !!ci && row.votes.counts;
      }
      if (row.met) s.total++;
      if (!current) { bump(row.met); if (!row.met) s.missed++; } else if (row.met) bump(true);
    } else { // score, pool
      const has = Object.prototype.hasOwnProperty.call(logs, p.key);
      row.count = has ? Number(logs[p.key]) : null; row.met = has;
      if (has) { s.total += row.count; s.logged++; }
      if (r.kind === 'score') { if (!current) { bump(has); if (!has) s.missed++; } else if (has) bump(true); }
    }
    s.days.push(row);
  }
  s.avg = s.logged ? s.total / s.logged : null;
  s.todayRow = s.days.find(x => x.today) || null;
  s.landingsLeft = Math.max(0, r.buffers - s.landingsUsed);
  s.onTrack = s.missed === 0;
  return s;
}

export function standings(ch, members, today) {
  const r = R(ch);
  const rows = members.map(m => memberStats(ch, m, today, members));
  const by = {
    count: (a, b) => a.missed - b.missed || b.total - a.total,
    checkin: r.scoring === 'best' ? (a, b) => b.wins - a.wins || b.favs - a.favs || a.missed - b.missed : (a, b) => a.missed - b.missed || b.total - a.total,
    score: r.better === 'low'
      ? (a, b) => a.missed - b.missed || (a.avg ?? Infinity) - (b.avg ?? Infinity)
      : (a, b) => a.missed - b.missed || (b.avg ?? -Infinity) - (a.avg ?? -Infinity),
    pool: (a, b) => b.total - a.total,
    bingo: (a, b) => b.lines - a.lines || b.total - a.total,
  }[r.kind];
  rows.sort((a, b) => by(a, b) || a.name.localeCompare(b.name));
  return rows;
}

// What the chapter's stake means right now (or at the end).
export function outcome(ch, members, asOf) {
  const r = R(ch);
  const rows = standings(ch, members, asOf);
  const o = { rows, owes: null, rolledOver: false, winner: null, pot: 0, slips: 0 };
  if (!rows.length) return o;
  const first = rows[0], last = rows[rows.length - 1];
  const scoreOf = x => r.kind === 'checkin' && r.scoring === 'best' ? [x.wins, x.favs] : r.kind === 'bingo' ? [x.lines, x.total] : r.kind === 'score' ? [x.missed, x.avg] : [x.missed, x.total];
  const tie = (a, b) => JSON.stringify(scoreOf(a)) === JSON.stringify(scoreOf(b));
  o.slips = rows.reduce((t, x) => t + x.missed, 0);
  o.pot = o.slips * (Number(r.slipFee) || 0);
  if (r.kind === 'pool') {
    o.poolTotal = rows.reduce((t, x) => t + x.total, 0);
    o.poolDone = r.goal > 0 && o.poolTotal >= r.goal;
    o.winner = first.total > 0 ? first : null;
    return o;
  }
  if (r.kind === 'checkin' && r.scoring === 'best') {
    o.winner = first.wins > 0 || first.favs > 0 ? first : null;
    if (rows.length > 1 && !tie(first, last)) o.owes = last;
    return o;
  }
  if (r.kind === 'bingo') {
    o.winner = first.total > 0 ? first : null;
    if (rows.every(x => x.full)) { o.allMade = true; o.rolledOver = rollChoice(ch, members).choice === 'roll'; o.groupDinner = !o.rolledOver; }
    else if (rows.length > 1 && !tie(first, last)) o.owes = last;
    return o;
  }
  o.winner = first.missed === 0 || first.total > 0 ? first : null;
  if (rows.every(x => x.missed === 0)) { o.allMade = true; o.rolledOver = rollChoice(ch, members).choice === 'roll'; o.groupDinner = !o.rolledOver; }
  else o.owes = last;
  return o;
}
export const dinnerOutcome = outcome;
// When everyone made it, the group votes: dinner together now, or roll it over to next month. Most taps wins; no votes rolls over.
export function rollChoice(ch, members) {
  let dinner = 0, roll = 0;
  for (const m of members) { const v = m.roll?.[ch.id]; if (v === 'dinner') dinner++; else if (v === 'roll') roll++; }
  // A tie goes to whoever set the challenge: their own tap decides.
  const tie = dinner === roll && dinner > 0, setterVote = members.find(m => m.id === ch.setBy)?.roll?.[ch.id];
  return { dinner, roll, tie, setBy: ch.setBy, choice: tie ? (setterVote || 'roll') : dinner > roll ? 'dinner' : 'roll' };
}

export function potFor(chapters, members, ch) {
  const sorted = [...chapters].sort((a, b) => a.startDate.localeCompare(b.startDate));
  let pot = 1;
  for (const c of sorted) {
    if (c.startDate >= ch.startDate) break;
    const out = outcome(c, members, c.endDate);
    pot = out.rolledOver ? pot + 1 : 1;
  }
  return pot;
}
export function ledger(chapters, members, today) {
  const sorted = [...chapters].sort((a, b) => a.startDate.localeCompare(b.startDate));
  return sorted.filter(c => c.endDate < today).map(c => {
    const out = outcome(c, members, c.endDate);
    return { chapter: c, owes: out.owes ? out.owes.name : null, winner: out.winner ? out.winner.name : null, pot: potFor(chapters, members, c), money: out.pot, poolDone: out.poolDone };
  });
}
export function peak(ch) {
  const r = R(ch), n = periods(ch).length;
  if (r.kind !== 'count') return { peak: 1, total: n - r.buffers, rampDays: n };
  const ramp = n - r.buffers;
  return { peak: r.start + r.step * (ramp - 1), total: ramp * r.start + r.step * ramp * (ramp - 1) / 2, rampDays: ramp };
}

// Who may set the next challenge after `ch`.
function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function nextSetter(chapters, members, today) {
  const sorted = [...chapters].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const last = sorted[sorted.length - 1];
  if (!last) return { mode: 'anyone' };
  const r = R(last);
  if (r.nextPicker === 'random' && members.length) {
    const ids = [...members].sort((a, b) => a.id.localeCompare(b.id));
    const pick = ids[hash(last.id) % ids.length];
    return { mode: 'random', id: pick.id, name: pick.name };
  }
  if (r.nextPicker === 'winner') {
    if (today <= last.endDate) return { mode: 'winner', pending: true };
    const w = outcome(last, members, last.endDate).winner;
    return w ? { mode: 'winner', id: w.id, name: w.name } : { mode: 'anyone' };
  }
  return { mode: 'anyone' };
}

// Money pot: the setter picks an amount and a few endings; friends tap their favourite.
// The app only keeps track: who's in, who has paid, which ending won, where it goes.
export const ENDINGS = { winner: 'Winner takes all', split: 'Split between everyone who made it', dinner: 'Spend it on a group dinner', top3: 'Top three share it' };
export function potState(ch, members, asOf) {
  const r = R(ch), amount = Number(ch.potAmount) || 0, endings = (ch.potEndings || []).filter(k => typeof k === 'string' && Object.hasOwn(ENDINGS, k));
  if (!amount || !endings.length) return null;
  const tally = Object.fromEntries(endings.map(k => [k, 0]));
  const inn = [], paid = [];
  // One ending means the setter decided: everyone in the group is in the pot, nobody votes.
  const fixed = endings.length === 1;
  for (const m of members) {
    const p = m.pot?.[ch.id];
    if (fixed) { inn.push(m); if (p?.paid) paid.push(m); continue; }
    if (!p?.vote || !(p.vote in tally)) continue;
    tally[p.vote]++; inn.push(m); if (p.paid) paid.push(m);
  }
  let ending = fixed ? endings[0] : null, top = 0;
  if (!fixed) for (const k of endings) if (tally[k] > top) { top = tally[k]; ending = k; }
  const total = amount * inn.length;
  let goesTo = null;
  if (ending && asOf) {
    const rows = standings(ch, inn, asOf);
    if (ending === 'winner') goesTo = rows.length ? [rows[0]] : [];
    else if (ending === 'top3') goesTo = rows.slice(0, 3);
    else if (ending === 'split') goesTo = ['count', 'checkin', 'score'].includes(r.kind) && !(r.kind === 'checkin' && r.scoring === 'best') ? rows.filter(x => x.missed === 0) : r.kind === 'bingo' ? rows.filter(x => x.lines > 0) : rows;
  }
  return { amount, currency: ch.potCurrency || r.currency, endings, fixed, tally, ending, inn, paid, total, goesTo };
}

// Who may rename the group: whoever set the current challenge; for older groups without that,
// the person who made the group (the first to join).
export function groupNamer(meta, members, today) {
  const ch = currentChapter(meta.chapters || [], today);
  if (ch?.setBy && members.some(m => m.id === ch.setBy)) return ch.setBy;
  if (meta.createdBy && members.some(m => m.id === meta.createdBy)) return meta.createdBy;
  const first = [...members].sort((a, b) => String(a.joinedAt).localeCompare(String(b.joinedAt)))[0];
  return first ? first.id : null;
}

// Who may remove a friend or close the group: the person who made it; if they are gone
// (or for older groups), the earliest member.
export function groupOwner(meta, members) {
  if (meta.createdBy && members.some(m => m.id === meta.createdBy)) return meta.createdBy;
  const first = [...members].sort((a, b) => String(a.joinedAt).localeCompare(String(b.joinedAt)))[0];
  return first ? first.id : null;
}
