import { rollChoice, R, todayIn, addDays, daysBetween, currentChapter, memberStats, standings, outcome, potFor, ledger, peak, periods, periodOf, periodWord, restWord, votesFor, favsFor, nextSetter, potState, ENDINGS, groupNamer, groupOwner } from '/logic.js?v=1797418006';

const $app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => n == null ? '–' : Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const nice = iso => { const d = new Date(iso + 'T12:00:00Z'); return `${DOW[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; };
const short = iso => { const d = new Date(iso + 'T12:00:00Z'); return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`; };
const cap = x => { x = String(x); return x.charAt(0).toUpperCase() + x.slice(1); };
const plural = (n, w, ws) => `${fmt(n)} ${n === 1 ? w : (ws || w + 's')}`;
const dinners = n => n === 1 ? 'dinner' : `${n} dinners`;
const money = (ch, n) => `${esc(R(ch).currency)}${fmt(n)}`;

const LOGO = 'data:image/png;base64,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';
const I = {
  home: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 10.5 12 4l8 6.5V20H4z"/></svg>',
  chart: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 18v-5M12 18V7M17 18v-8"/></svg>',
  cam: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  share: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M8 8l4-4 4 4M5 13v7h14v-7"/></svg>',
  arrow: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M7 17 17 7M9 7h8v8"/></svg>',
};

function toast(msg) {
  const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2600);
}
async function api(path, body) {
  const res = await fetch('/api/' + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}

// ---- identity (per group, on this phone) ----
const idKey = g => 'baton:' + g;
const getMe = g => { try { return JSON.parse(localStorage.getItem(idKey(g))); } catch { return null; } };
const setMe = (g, v) => localStorage.setItem(idKey(g), JSON.stringify(v));
// Every group this phone has joined, with the last name we saw for it.
const NAMES = 'baton-names';
const myGroups = () => Object.keys(localStorage).filter(k => k.startsWith('baton:')).map(k => k.slice(6)).filter(g => getMe(g)?.memberId);
const groupNames = () => { try { return JSON.parse(localStorage.getItem(NAMES)) || {}; } catch { return {}; } };
const saveName = (g, n) => { const m = groupNames(); if (m[g] !== n) { m[g] = n; localStorage.setItem(NAMES, JSON.stringify(m)); } };

const S = { gid: null, group: null, members: [], today: null, me: null, tab: new URLSearchParams(location.search).get('tab') || 'today', day: 'cur', busy: false };
const meM = () => S.members.find(m => m.id === S.me?.memberId);

function route() {
  const m = location.pathname.match(/^\/g\/([\w-]+)/);
  if (m && location.hash.startsWith('#me=')) {
    const [memberId, token] = location.hash.slice(4).split('.');
    if (memberId && token) setMe(m[1], { memberId, token });
    history.replaceState(null, '', location.pathname + location.search);
  }
  if (!m) {
    // Opening the app (home-screen icon or the bare address) goes straight back to your group.
    // Only "Start a new group" (/?new) or a template link shows the start screen.
    const q = new URLSearchParams(location.search), mine = myGroups(), last = localStorage.getItem('baton-last');
    const go = mine.includes(last) ? last : mine[0];
    if (go && !q.has('new') && !q.has('tpl')) { history.replaceState(null, '', '/g/' + go); return route(); }
    return renderCreate();
  }
  S.gid = m[1]; S.me = getMe(S.gid);
  if (S.me) localStorage.setItem('baton-last', S.gid);
  load(true);
}
async function load(first) {
  try {
    const d = await api('groups/' + S.gid);
    // The 8-second refresh only redraws when something actually changed, so the screen (logo, photos, rings) never flickers.
    const raw = JSON.stringify(d); if (!first && raw === S.lastRaw && S.today === todayIn(d.group.tz)) return; S.lastRaw = raw;
    if (!first && S.members.length) announce(S.members, d.members, d.group);
    S.group = d.group; S.members = d.members; S.today = todayIn(d.group.tz); saveName(S.gid, d.group.name);
    if (S.me && !S.members.some(x => x.id === S.me.memberId)) S.me = null;
    if (!document.querySelector('.sheet-bg')) render();
  } catch (e) {
    if (first) $app.innerHTML = `<div class="wrap"><div class="h1" style="margin-top:30vh">Hmm.</div><p class="muted" style="margin-top:10px">${esc(e.message)}</p><a class="link" href="/?new" style="display:inline-block;margin-top:18px">Start a new group</a></div>`;
  }
}
setInterval(() => { if (S.gid && document.visibilityState === 'visible' && !S.busy && !document.activeElement?.matches('input,textarea,[contenteditable]')) load(); }, 8000);
// When a friend logs something while you're looking, say so.
function announce(before, after, group) {
  const ch = currentChapter(group.chapters, todayIn(group.tz)); if (!ch) return;
  const r = R(ch), msgs = [];
  for (const m of after) {
    if (m.id === S.me?.memberId) continue;
    const o = before.find(x => x.id === m.id);
    if (!o) { msgs.push(`${m.name} joined`); continue; }
    const a = m.logs?.[ch.id] || {}, b = o.logs?.[ch.id] || {};
    let add = 0; for (const k in a) add += (Number(a[k]) || 0) - (Number(b[k]) || 0);
    if (r.kind === 'score') { for (const k in a) if (a[k] !== b[k]) msgs.push(`${m.name} logged ${fmt(a[k])} ${r.unit}`); }
    else if (add > 0) msgs.push(`${m.name} logged ${fmt(add)} ${r.unit}`);
    const ca = m.checkins?.[ch.id] || {}, cb = o.checkins?.[ch.id] || {};
    for (const k in ca) if (!cb[k]) msgs.push(r.kind === 'bingo' ? `${m.name} ticked "${r.squares[Number(k.slice(1))] || 'a square'}"` : `${m.name} just posted`);
  }
  if (msgs.length) toast(msgs.length > 2 ? `${msgs[0]}, and ${msgs.length - 1} more` : msgs.join(' · '));
}
document.addEventListener('visibilitychange', () => { if (S.gid && document.visibilityState === 'visible') load(); });

function render() {
  if (!S.me) return renderJoin();
  if (S.tab === 'table') renderTable(); else if (S.tab === 'group') renderGroup(); else renderToday();
}

// ---- shared bits ----
const TONES = [['#7a5a6e', '#3e2c38'], ['#5c7a68', '#2b3d33'], ['#5f7388', '#2c3a48'], ['#7d6a56', '#3d3329'], ['#4f6f86', '#24394a'], ['#6c6482', '#332f42']];
function hashStr(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
const initials = n => esc(String(n || '?').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?');
const photoUrl = pid => `/api/groups/${S.gid}/photo/${pid}`;
function av(m, size = 44, cls = '') {
  if (!m) return '';
  const st = `width:${size}px;height:${size}px;font-size:${Math.round(size * .36)}px;`;
  if (m.avatar) return `<span class="av ${cls}" style="${st}background-image:url(${photoUrl(m.avatar)})"></span>`;
  const [a, b] = TONES[hashStr(m.id || m.name) % TONES.length];
  return `<span class="av ${cls}" style="${st}background:radial-gradient(circle at 35% 30%,${a},${b})">${initials(m.name)}</span>`;
}
const nameOf = m => m.id === S.me?.memberId ? 'You' : esc(m.name);
function glassTile(icon, value, label, v = 0) {
  const b = [['b1', 'b2'], ['b3', 'b4'], ['b1', 'b3']][v % 3];
  return `<div class="glass tile"><div class="blobs"><i class="${b[0]}"></i><i class="${b[1]}"></i></div><div class="gin"><span class="gico">${icon}</span><div><div class="gv">${value}</div><div class="gl">${label}</div></div></div></div>`;
}
function tabs() {
  const me = meM();
  const t = (k, inner) => `<button class="tbtn ${S.tab === k ? 'on' : ''}" data-tab="${k}" aria-label="${k}">${inner}</button>`;
  return `<nav class="tabbar">${t('today', I.home)}${t('table', I.chart)}${t('group', av(me, 34))}</nav>`;
}
function bindTabs() { $app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { S.tab = b.dataset.tab; S.day = 'cur'; render(); scrollTo(0, 0); }); }
function top(ch) {
  return `<div class="between" style="margin-top:6px"><div class="logo"><img class="lmark" src="${LOGO}" alt="">Baton Club</div>${ch ? `<div class="sel">${esc(ch.name)}</div>` : ''}</div>`;
}
const KLABEL = { count: 'A number that grows', checkin: 'Did it', best: 'Best entry wins', score: 'Score', pool: 'Group pool', bingo: 'Bingo board' };
const kindKey = ch => { const r = R(ch); return r.kind === 'checkin' && r.scoring === 'best' ? 'best' : r.kind; };
function ruleChips(ch) {
  const r = R(ch), out = [];
  const cad = { daily: 'Every day', weekly: 'Once a week', monthly: 'Once this month' }[r.cadence];
  if (r.kind === 'count') out.push(r.step ? `Start at ${fmt(r.start)}, add ${fmt(r.step)} a day` : `${fmt(r.start)} ${esc(r.unit)} a day`);
  else if (r.kind === 'bingo') out.push(`${r.squares.length} squares`, 'Any order');
  else out.push(cad);
  if (kindKey(ch) === 'best') out.push('Friends pick the best');
  if (r.kind === 'checkin' && r.scoring !== 'best') out.push('Friends say if it counts');
  if (r.kind === 'score') out.push(r.better === 'low' ? 'Lowest wins' : 'Highest wins', `in ${esc(r.unit)}`);
  if (r.kind === 'pool') out.push(`Together to ${fmt(r.goal)} ${esc(r.unit)}`);
  if ((r.kind === 'checkin' || r.kind === 'bingo') && r.proof === 'photo') out.push('Photo needed');
  if (r.buffers) out.push(plural(r.buffers, restWord(ch)));
  if (r.slipFee) out.push(`${money(ch, r.slipFee)} per slip`);
  out.push(esc(r.stake));
  if (r.nextPicker === 'winner') out.push('Winner picks next'); else if (r.nextPicker === 'random') out.push('Random pick for next');
  return `<div class="chips">${out.map(x => `<span class="chip">${x}</span>`).join('')}</div>`;
}
function dots(stats, big) {
  return `<div class="dots ${big ? 'lg' : ''}">${stats.days.map(d => {
    const c = d.landing ? 'rest' : d.met ? 'ok' : d.today ? 'now' : (!d.future && !d.before) ? 'miss' : '';
    return `<i class="${c}" title="${esc(d.key)}"></i>`;
  }).join('')}</div>`;
}
function selPeriod(ch) {
  const r = R(ch), ps = periods(ch), cur = periodOf(ch, S.today);
  if (!cur) return null;
  const i = ps.findIndex(p => p.key === cur.key);
  let prev = null;
  if (r.cadence === 'daily') prev = periodOf(ch, addDays(S.today, -1));
  else if (r.cadence === 'weekly' && i > 0) prev = ps[i - 1];
  const sel = S.day === 'prev' && prev ? prev : cur;
  return { ps, cur, prev, sel, isCur: sel === cur };
}
const whenWord = (ch, isCur) => ({ daily: isCur ? 'today' : 'yesterday', weekly: isCur ? 'this week' : 'last week', monthly: 'this month' }[R(ch).cadence]);
const periodLabel = (ch, p, ps) => ({ daily: `Day ${p.n}`, weekly: `Week ${p.n} of ${ps.length}`, monthly: `${short(ch.startDate)} to ${short(ch.endDate)}` }[R(ch).cadence]);
function periodSwitch(ch, P) {
  if (!P.prev) return '';
  const w = R(ch).cadence === 'weekly' ? ['This week', 'Last week'] : ['Today', 'Yesterday'];
  return `<div class="seg" style="margin-top:20px"><button class="${P.isCur ? 'on' : ''}" data-day="cur">${w[0]}</button><button class="${P.isCur ? '' : 'on'}" data-day="prev">${w[1]}</button></div>`;
}
function bindDay() { $app.querySelectorAll('[data-day]').forEach(b => b.onclick = () => { S.day = b.dataset.day; render(); }); }
function patchMe(member) { const i = S.members.findIndex(m => m.id === member.id); if (i >= 0) S.members[i] = member; }
async function post(action, body) {
  S.busy = true;
  try { const d = await api(`groups/${S.gid}/${action}`, { ...S.me, ...body }); if (d.token) { S.me = { ...S.me, token: d.token }; setMe(S.gid, S.me); } if (d.member) patchMe(d.member); if (d.group) S.group = { ...S.group, ...d.group }; if (d.members) S.members = d.members; render(); return true; }
  catch (e) { toast(e.message); return false; }
  finally { S.busy = false; }
}
async function shrink(file, max = 1400) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.8);
}
function sheet(html, bind, after = render) {
  const bg = document.createElement('div'); bg.className = 'sheet-bg';
  bg.innerHTML = `<div class="sheet"><div class="grab"></div>${html}</div>`;
  const close = () => { bg.remove(); after(); };
  bg.onclick = e => { if (e.target === bg) close(); };
  document.body.appendChild(bg); bind?.(bg.querySelector('.sheet'), close);
  return close;
}
function timeAgo(iso) {
  const d = new Date(iso), mins = Math.round((Date.now() - d) / 60000);
  if (mins < 1) return 'Just now'; if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60); if (h < 24) return `${h} h ago`;
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

// ---- setting up a challenge: pick a template, then tweak a short settings list ----
const TEMPLATES = [
  { id: 'ladder', days: 30, t: 'Daily count', s: 'A bit more each day', ch: { kind: 'count', name: 'Push-ups', unit: 'push-ups', start: 10, step: 10, buffers: 4 } },
  { id: 'dish', days: 28, t: 'Dish of the week', s: 'Best plate wins', ch: { kind: 'checkin', scoring: 'best', cadence: 'weekly', name: 'Dish of the week', proof: 'photo' } },
  { id: 'daily', days: 30, t: 'Daily habit', s: 'Did it or not', ch: { kind: 'checkin', cadence: 'daily', name: 'Read 20 pages', buffers: 3 } },
  { id: 'race', days: 28, t: 'Saturday 5k', s: 'Fastest time wins', ch: { kind: 'score', cadence: 'weekly', better: 'low', name: 'Saturday 5k', unit: 'minutes', buffers: 1 } },
  { id: 'pool', days: 30, t: 'Together', s: 'One shared goal', ch: { kind: 'pool', cadence: 'daily', name: 'Kilometres together', unit: 'km', goal: 500 } },
  { id: 'bingo', days: 30, t: 'Bingo', s: '9 things to do', ch: { kind: 'bingo', name: 'Winter bingo', squares: ['Swim in cold water', 'Cook for six', 'Watch a sunrise', 'Call grandma', 'Finish a book', 'Climb something', 'Phone-free day', 'Try a new sport', 'Write a letter'] } },
];
TEMPLATES.push({ id: 'own', days: 30, t: 'Start from scratch', s: 'Any idea. Set every rule yourself.', ch: { kind: 'checkin', name: '' } });
const BASE = { scoring: 'complete', cadence: 'daily', proof: 'optional', better: 'high', buffers: 0, goal: 0, start: 10, step: 10, unit: '', squares: [], stake: 'Last place buys dinner', slipFee: 0, potAmount: 0, potEndings: ['winner', 'split', 'dinner'], nextPicker: 'anyone' };
const tplOf = () => 'own';
const clone = o => JSON.parse(JSON.stringify(o));
function newDraft(id, keep = {}) { const t = TEMPLATES.find(x => x.id === id); return { ...BASE, days: t.days, ...clone(t.ch), ...keep, tpl: id }; }
function draftOf(ch) { return { ...BASE, ...clone(ch), days: daysBetween(ch.startDate, ch.endDate) + 1, tpl: tplOf(ch) }; }
function tplArt(id) {
  const blob = (a, b) => `<div class="blobs"><i class="${a}"></i><i class="${b}"></i></div>`;
  if (id === 'dish') return blob('b3', 'b2') + `<div class="tpick">${[0, 1, 0, 0].map(x => `<i class="${x ? 'on' : ''}">${x ? '★' : ''}</i>`).join('')}</div>`;
  if (id === 'own') return blob('b2', 'b4') + '<span class="plus">+</span>';
  if (id === 'ladder') return blob('b1', 'b3') + `<div class="tring"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="25" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="6"/><circle cx="30" cy="30" r="25" fill="none" stroke="rgba(172,198,205,.9)" stroke-width="6" stroke-linecap="round" stroke-dasharray="110 157" transform="rotate(-90 30 30)"/></svg><b>+10</b></div>`;
  if (id === 'daily') return blob('b3', 'b4') + `<div class="tdots">${[1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 0, 0].map(x => `<i class="${x ? 'on' : ''}"></i>`).join('')}</div>`;
  if (id === 'race') return blob('b2', 'b3') + '<div class="tbig">24:10</div>';
  if (id === 'pool') return blob('b1', 'b4') + '<div class="tbig" style="font-size:26px">212<span style="font-size:15px;color:var(--muted)"> / 500 km</span></div><div class="bar" style="position:absolute;left:14px;right:14px;top:66px"><i style="width:42%"></i></div>';
  return blob('b1', 'b2') + `<div class="tbingo">${[1, 0, 1, 0, 1, 0, 0, 1, 0].map(x => `<i class="${x ? 'on' : ''}"></i>`).join('')}</div>`;
}
const TYPES = { count: 'A number that grows', checkin: 'Did it or not', best: 'Best entry wins', score: 'A score', pool: 'One shared goal', bingo: 'Bingo board' };
const CAD = { daily: 'Every day', weekly: 'Once a week', monthly: 'Once a month' };
const PICKERS = {
  cadence: ['How often', CAD],
  scoring: ['How you win', { complete: 'Friends say if it counts', best: 'Friends pick the best' }],
  better: ['Who wins', { low: 'Lowest', high: 'Highest' }],
  proof: ['Proof', { optional: 'Photo or note', photo: 'Photo needed' }],
  nextPicker: ['Who picks next', { anyone: 'Anyone', winner: 'Winner', random: 'Random friend' }],
};
function tilesHTML() {
  return `<div class="tplgrid">${TEMPLATES.map(t => `<button type="button" class="tcard ${t.id === 'own' ? 'own' : ''}" data-tpl="${t.id}">${tplArt(t.id)}<span class="lab">${t.t}<small>${t.s}</small></span></button>`).join('')}</div>`;
}
function setupHTML(d, extra = '', skip = new Set()) {
  const k = kindKey(d), r = R(d);
  const inp = (label, key, type = 'text', ph = '', attrs = '') => `<label class="set"><span>${label}</span><input data-k="${key}" type="${type}" value="${esc(d[key] ?? '')}" placeholder="${esc(ph)}" ${type === 'number' ? 'inputmode="decimal" min="0"' : ''} ${attrs}></label>`;
  const pick = (label, key, val) => `<button type="button" class="set" data-pick="${key}"><span>${label}</span><em>${esc(val)}</em></button>`;
  const rows = [inp('Name', 'name', 'text', 'Name it', 'maxlength="30"')];
  if (d.tpl === 'own') rows.push(pick('How it works', 'type', TYPES[k]));
  rows.push(pick('Duration', 'days', `${d.days} days · ${d.startDate === (S.today || todayIn(Intl.DateTimeFormat().resolvedOptions().timeZone)) ? 'from today' : 'from ' + short(d.startDate)}`));
  if (['checkin', 'best', 'score', 'pool'].includes(k)) rows.push(pick('How often', 'cadence', CAD[r.cadence]));
  if (k === 'checkin' || k === 'best') rows.push(pick('How you win', 'scoring', PICKERS.scoring[1][r.scoring]));
  if (k === 'count') rows.push(inp('Start at', 'start', 'number'), inp('Add each day', 'step', 'number'));
  if (['count', 'score', 'pool'].includes(k)) rows.push(inp('Counted in', 'unit', 'text', 'Reps', 'maxlength="16"'));
  if (k === 'pool') rows.push(inp('Group goal', 'goal', 'number'));
  if (k === 'score') rows.push(pick('Who wins', 'better', PICKERS.better[1][r.better]));
  if (k === 'bingo') rows.push(pick('Squares', 'squares', `${(d.squares || []).filter(Boolean).length} squares`));
  if (['checkin', 'best', 'bingo'].includes(k)) rows.push(pick('Proof', 'proof', PICKERS.proof[1][r.proof]));
  if (['count', 'checkin', 'best', 'score'].includes(k) && r.cadence !== 'monthly') rows.push(inp(r.cadence === 'weekly' ? 'Skip weeks' : 'Rest days', 'buffers', 'number'));
  const rules = [inp('Stake', 'stake', 'text', 'Last place buys dinner', 'maxlength="60"'), inp(`Pay per slip (${esc(r.currency)})`, 'slipFee', 'number', '0'),
    pick('Pot', 'pot', d.potAmount ? `${r.currency}${fmt(d.potAmount)} each` : 'None'), pick('Who picks next', 'nextPicker', PICKERS.nextPicker[1][r.nextPicker])];
  const keep = x => !([...skip].some(key => x.includes(`data-k="${key}"`) || x.includes(`data-pick="${key}"`)));
  const a = rows.filter(keep), b = rules.filter(keep);
  return `${a.length ? `<div class="setlabel">Challenge</div><div class="settings">${a.join('')}</div>` : ''}
    ${b.length ? `<div class="setlabel">Stakes</div><div class="settings">${b.join('')}</div>` : ''}${extra}`;
}
// Wire the setup UI. `get`/`set` read and replace the draft; `redraw` re-renders the page.
function bindSetup(root, get, redraw) {
  root.querySelectorAll('[data-k]').forEach(i => i.oninput = () => { get()[i.dataset.k] = i.value; });
  const sheetR = (h, bnd) => sheet(h, bnd, () => { const sc = root.closest?.('.page') || root; const y = sc.scrollTop; redraw(); sc.scrollTop = y; });
  root.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
    const key = b.dataset.pick, d = get();
    if (key === 'days') {
      const draw = n => `<div class="between"><div class="h3">Duration</div><span class="muted" style="font-size:14px">${short(d.startDate)} to ${short(addDays(d.startDate, n - 1))}</span></div>
        <div class="cal">${Array.from({ length: 30 }, (_, i) => `<button type="button" data-n="${i + 1}" class="${i + 1 < n ? 'in' : i + 1 === n ? 'end' : ''}">${i + 1}</button>`).join('')}</div>
        <div class="h2" style="margin-top:14px">${n} days</div><button class="cta" id="ok" style="margin-top:14px">Done</button>`;
      let n = Number(d.days) || 30;
      sheetR(draw(n), function bind(el, close) {
        el.querySelectorAll('[data-n]').forEach(x => x.onclick = () => { n = Number(x.dataset.n); el.innerHTML = '<div class="grab"></div>' + draw(n); bind(el, close); });
        el.querySelector('#ok').onclick = () => { d.days = n; close(); };
      });
    } else if (key === 'type') {
      sheetR(`<div class="h3">How it works</div><div class="settings" style="margin-top:14px">${Object.entries(TYPES).map(([v, t]) => `<button type="button" class="set" data-v="${v}"><span>${t}</span>${kindKey(d) === v ? '<b class="ice">✓</b>' : ''}</button>`).join('')}</div>`,
        (el, close) => el.querySelectorAll('[data-v]').forEach(x => x.onclick = () => { const v = x.dataset.v; d.kind = v === 'best' ? 'checkin' : v; d.scoring = v === 'best' ? 'best' : 'complete'; if (v === 'pool' && !Number(d.goal)) d.goal = 100; if (v === 'bingo' && !(d.squares || []).length) d.squares = TEMPLATES.find(t => t.id === 'bingo').ch.squares.slice(); close(); }));
    } else if (PICKERS[key]) {
      const [title, opts] = PICKERS[key];
      sheetR(`<div class="h3">${title}</div><div class="settings" style="margin-top:14px">${Object.entries(opts).map(([v, t]) => `<button type="button" class="set" data-v="${v}"><span>${t}</span>${R(d)[key] === v ? '<b class="ice">✓</b>' : ''}</button>`).join('')}</div>`,
        (el, close) => el.querySelectorAll('[data-v]').forEach(x => x.onclick = () => { d[key] = x.dataset.v; close(); }));
    } else if (key === 'squares') {
      sheetR(`<div class="h3">Bingo squares</div><div class="sub" style="margin-top:4px">One per line. 4, 9 or 16 of them.</div><textarea class="in" id="sqs" style="margin-top:12px;min-height:240px;line-height:1.5">${esc((d.squares || []).join('\n'))}</textarea><button class="cta" id="ok" style="margin-top:12px">Done</button>`,
        (el, close) => el.querySelector('#ok').onclick = () => { d.squares = el.querySelector('#sqs').value.split('\n').map(x => x.trim()).filter(Boolean); close(); });
    } else if (key === 'pot') {
      sheetR(`<div class="h3">Money pot</div><div class="sub" style="margin-top:4px;line-height:1.45">Everyone puts in the same amount. Friends vote how it ends when they join. You pay each other outside the app.</div>
        <div class="settings" style="margin-top:14px"><label class="set"><span>Each person puts in (${esc(R(d).currency)})</span><input id="pamt" type="number" inputmode="decimal" min="0" placeholder="0" value="${d.potAmount || ''}"></label></div>
        <div class="setlabel">Endings friends can vote for</div><div class="settings">${Object.entries(ENDINGS).map(([k2, t]) => `<label class="set"><span>${t}</span><input type="checkbox" value="${k2}" ${(d.potEndings || []).includes(k2) ? 'checked' : ''} style="width:20px;height:20px;flex:none;accent-color:#ACBFCD"></label>`).join('')}</div>
        <button class="cta" id="ok" style="margin-top:14px">Done</button>`,
        (el, close) => el.querySelector('#ok').onclick = () => { d.potAmount = Number(el.querySelector('#pamt').value) || 0; d.potEndings = [...el.querySelectorAll('[type=checkbox]:checked')].map(x => x.value); close(); });
    }
  });
}
// The settings for a challenge open as their own screen: a live preview card on top,
// the two or three choices that matter as big buttons, and the rest under "More options".
const todayTz = () => S.today || todayIn(Intl.DateTimeFormat().resolvedOptions().timeZone);
function previewLine(d) {
  const k = kindKey(d), r = R(d), u = d.unit || '', n = Number(d.days) || 30;
  const often = { daily: 'every day', weekly: 'once a week', monthly: 'once a month' }[r.cadence];
  if (k === 'count') { const a = Number(d.start) || 0, b = Number(d.step) || 0; return `${fmt(a)}${u ? ' ' + esc(u) : ''} today, ${fmt(a + b)} tomorrow, ${fmt(a + b * (n - 1))} on day ${n}`; }
  if (k === 'best') return `Post one ${often === 'every day' ? 'a day' : often.replace('once ', '')}. Friends pick the best.`;
  if (k === 'checkin') return `Did it or not, ${often}. Friends say if it counts.`;
  if (k === 'score') return `Log ${u ? esc(u) : 'a score'} ${often}. ${r.better === 'low' ? 'Lowest' : 'Highest'} wins.`;
  if (k === 'pool') return `Everyone adds up to ${fmt(Number(d.goal) || 0)}${u ? ' ' + esc(u) : ''} together`;
  return `${(d.squares || []).filter(Boolean).length} squares to tick off. Lines win.`;
}
function previewMeta(d) {
  const n = Number(d.days) || 30, from = d.startDate === todayTz() ? 'from today' : 'from ' + short(d.startDate);
  const stake = d.potAmount ? `${R(d).currency}${fmt(d.potAmount)} pot` : (d.stake || 'Bragging rights');
  return `<span>${n} days · ${from}</span><span>${esc(stake)}</span>`;
}
const ochip = (attr, label, on) => `<button type="button" class="ochip ${on ? 'on' : ''}" ${attr}>${label}</button>`;
// The name follows "Counted in" while it is still just the unit's name (Push-ups -> Reps); a name you typed stays.
function setUnit(d, v) { const same = String(d.name || '').trim().toLowerCase() === String(d.unit || '').trim().toLowerCase(); d.unit = v; if (!d.name || same) d.name = cap(v); }
const POT_SHORT = { winner: 'Winner takes all', split: 'Split', dinner: 'Group dinner', top3: 'Top three' };
const UNITS = { count: ['reps', 'push-ups', 'squats', 'minutes'], score: ['minutes', 'points', 'km'], pool: ['km', 'hours', 'pages'] };
// "More options": the same chips in small groups, never a list of fields. Anything you type opens a small sheet.
function moreHTML(d, part) {
  const k = kindKey(d), r = R(d), g = [];
  const grp = (label, chips) => g.push(`<div class="olab">${label}</div><div class="ochips">${chips.join('')}</div>`);
  if (d.tpl !== 'own' && (k === 'checkin' || k === 'best')) grp('How you win', [ochip('data-win="complete"', 'Friends say if it counts', k === 'checkin'), ochip('data-win="best"', 'Friends pick the best', k === 'best')]);
  if (k === 'score' || k === 'pool') grp('How often', Object.entries(CAD).map(([v, t]) => ochip(`data-set="cadence" data-v="${v}"`, t, r.cadence === v)));
  if (UNITS[k]) { const list = UNITS[k].includes(d.unit) || !d.unit ? UNITS[k] : [d.unit, ...UNITS[k]]; grp('Counted in', [...list.map(u => ochip(`data-set="unit" data-v="${esc(u)}"`, esc(cap(u)), d.unit === u)), ochip('data-type-in="unit"', 'Other', false)]); }
  if (['checkin', 'best', 'bingo'].includes(k)) grp('Proof', Object.entries(PICKERS.proof[1]).map(([v, t]) => ochip(`data-set="proof" data-v="${v}"`, t, r.proof === v)));
  if (['count', 'checkin', 'best', 'score'].includes(k) && r.cadence !== 'monthly') { const b = Number(d.buffers) || 0, w = r.cadence === 'weekly'; grp(w ? 'Weeks you can skip' : 'Rest days', [0, 1, 2, 3, 4, 5].map(x => ochip(`data-set="buffers" data-v="${x}"`, x === 0 ? 'None' : String(x), b === x))); }
  if (part === 'rules') return g.join('');
  g.length = 0;
  const fee = Number(d.slipFee) || 0, cur = esc(r.currency);
  grp('Pay for each slip', [0, 1, 2, 5].map(x => ochip(`data-set="slipFee" data-v="${x}"`, x ? cur + x : 'Nothing', fee === x)).concat([1, 2, 5, 0].includes(fee) ? [ochip('data-type-in="slipFee"', 'Other', false)] : [ochip('data-type-in="slipFee"', cur + fmt(fee), true)]));
  grp('Who picks the next challenge', Object.entries(PICKERS.nextPicker[1]).map(([v, t]) => ochip(`data-set="nextPicker" data-v="${v}"`, t, r.nextPicker === v)));
  return g.join('');
}
function editorHTML(d, title, open) {
  const k = kindKey(d), r = R(d), skip = new Set(['name', 'days', 'type']);
  const chip = ochip;
  const step = (key, by, label) => `<div class="stepr"><button type="button" class="pm" data-step="${key}" data-by="${-by}">−</button><input data-k="${key}" data-live type="number" inputmode="decimal" min="0" value="${esc(d[key] ?? '')}" aria-label="${label}"><button type="button" class="pm" data-step="${key}" data-by="${by}">+</button></div>`;
  const parts = [];
  if (d.tpl === 'own') parts.push(`<div class="olab">How it works</div><div class="ochips">${Object.entries(TYPES).map(([v, t]) => chip(`data-type="${v}"`, t, k === v)).join('')}</div>`);
  const n = Number(d.days) || 30, preset = [7, 14, 30].includes(n);
  parts.push(`<div class="olab">Duration</div><div class="ochips g4">${[7, 14, 30].map(x => chip(`data-days="${x}"`, `${x} days`, n === x)).join('')}${chip('data-pick="days"', preset ? 'Other' : `${n} days`, !preset)}</div>`);
  if (k === 'count') { parts.push(`<div class="steps2"><div><div class="olab">Start with</div>${step('start', 5, 'Start with')}</div><div><div class="olab">Increments</div>${step('step', 5, 'Add each day')}</div></div>`); skip.add('start'); skip.add('step'); }
  if (k === 'checkin' || k === 'best') { parts.push(`<div class="olab">How often</div><div class="ochips">${Object.entries(CAD).map(([v, t]) => chip(`data-set="cadence" data-v="${v}"`, t, r.cadence === v)).join('')}</div>`); skip.add('cadence'); }
  if (k === 'score') { parts.push(`<div class="olab">Who wins</div><div class="ochips">${chip('data-set="better" data-v="low"', 'Lowest, like a time', r.better === 'low')}${chip('data-set="better" data-v="high"', 'Highest, like points', r.better === 'high')}</div>`); skip.add('better'); }
  if (k === 'pool') { parts.push(`<div class="olab">Group goal${d.unit ? ' in ' + esc(d.unit) : ''}</div><div class="steps2" style="grid-template-columns:1fr">${step('goal', 50, 'Group goal')}</div>`); skip.add('goal'); }
  if (k === 'bingo') { parts.push(`<div class="olab">Squares</div><div class="ochips">${chip('data-pick="squares"', `${(d.squares || []).filter(Boolean).length} squares · edit`, false)}</div>`); skip.add('squares'); }
  const stakeKey = d.potAmount ? 'pot' : (/^bragging/i.test(d.stake || '') ? 'brag' : /buys dinner/i.test(d.stake || '') ? 'dinner' : 'custom');
  const stakeHTML = (`<div class="ochips" style="margin-top:14px">${chip('data-stake="brag"', 'Bragging rights', stakeKey === 'brag')}${chip('data-stake="dinner"', 'Last buys dinner', stakeKey === 'dinner')}${chip('data-potpick', 'Pot', stakeKey === 'pot')}${chip('data-type-in="stake"', stakeKey === 'custom' ? esc(d.stake) : 'Write your own', stakeKey === 'custom')}</div>`);
  // The pot as big buttons too: how much each person puts in, then how it ends (the setter picks one).
  const amt = Number(d.potAmount) || 0, cur = esc(r.currency), ends = d.potEndings || [];
  const potHTML = stakeKey !== 'pot' ? '' : `<div class="olab">Each person puts in</div><div class="ochips g4">${[5, 10, 20].map(x => chip(`data-pamt="${x}"`, cur + x, amt === x)).join('')}${chip('data-type-in="potAmount"', [5, 10, 20].includes(amt) ? 'Other' : cur + fmt(amt), ![5, 10, 20].includes(amt))}</div>
    <div class="olab">How it ends</div><div class="ochips">${Object.entries(POT_SHORT).map(([v, t]) => chip(`data-pend="${v}"`, t, ends.length === 1 && ends[0] === v)).join('')}</div>`;
  return `<div class="glass pv"><div class="blobs"><i class="b1"></i><i class="b2"></i><i class="b3"></i></div><div class="gin">
      <input class="pvname" data-k="name" data-live maxlength="30" value="${esc(d.name || '')}" placeholder="Name it">
      <div class="pvline">${previewLine(d)}</div><div class="pvmeta">${previewMeta(d)}</div></div></div>
    ${parts.join('')}
    ${moreHTML(d, 'rules')}<div class="oh">Stakes</div>${stakeHTML}${potHTML}${moreHTML(d, 'stakes')}`;
}
function openEditor({ draft, title, extra = '', extraBind, sendLabel, onSend }) {
  const pg = document.createElement('div'); pg.className = 'page slidein';
  let open = false;
  const draw = () => {
    const y = pg.scrollTop;
    pg.innerHTML = `<div class="wrap" style="padding-bottom:40px"><div class="between" style="height:44px;margin-top:4px"><button class="link" id="back" style="font-size:16px">‹ Back</button><span class="muted" style="font-size:13px">${esc(title)}</span></div>
      ${editorHTML(draft, title, open)}${extra}<button class="cta" id="send" style="margin-top:22px">${sendLabel}</button></div>`;
    pg.scrollTop = y;
    pg.querySelector('#back').onclick = close;
    bindSetup(pg, () => draft, draw); extraBind?.(pg);
    const live = () => { pg.querySelector('.pvline').innerHTML = previewLine(draft); pg.querySelector('.pvmeta').innerHTML = previewMeta(draft); };
    pg.querySelectorAll('[data-k]').forEach(i => i.addEventListener('input', live));
    pg.querySelectorAll('[data-days]').forEach(b => b.onclick = () => { draft.days = Number(b.dataset.days); draw(); });
    pg.querySelectorAll('[data-type]').forEach(b => b.onclick = () => { const v = b.dataset.type; draft.kind = v === 'best' ? 'checkin' : v; draft.scoring = v === 'best' ? 'best' : 'complete'; if (v === 'pool' && !Number(draft.goal)) draft.goal = 100; if (v === 'bingo' && !(draft.squares || []).length) draft.squares = TEMPLATES.find(t => t.id === 'bingo').ch.squares.slice(); draw(); });
    pg.querySelectorAll('[data-set]').forEach(b => b.onclick = () => { const key = b.dataset.set; if (key === 'unit') { setUnit(draft, b.dataset.v); return draw(); } draft[key] = ['buffers', 'slipFee'].includes(key) ? Number(b.dataset.v) : b.dataset.v; draw(); });
    pg.querySelectorAll('[data-win]').forEach(b => b.onclick = () => { draft.scoring = b.dataset.win; draw(); });
    pg.querySelectorAll('[data-type-in]').forEach(b => b.onclick = () => {
      const key = b.dataset.typeIn, num = key === 'slipFee' || key === 'potAmount';
      const label = { potAmount: `Each person puts in (${esc(R(draft).currency)})`, unit: 'Counted in', slipFee: `Pay for each slip (${esc(R(draft).currency)})`, stake: 'Your own stake' }[key];
      const ph = { potAmount: '15', unit: 'Laps', slipFee: '3', stake: 'Loser cooks for everyone' }[key];
      const cur = key === 'stake' && /^(bragging rights|last place buys dinner)$/i.test(draft.stake || '') ? '' : (draft[key] || '');
      sheet(`<div class="h3">${label}</div><input class="in" id="tv" style="margin-top:14px" ${num ? 'type="number" inputmode="decimal" min="0"' : 'maxlength="60"'} placeholder="${ph}" value="${esc(cur)}"><button class="cta" id="ok" style="margin-top:12px">Done</button>`,
        (el, close) => { const i = el.querySelector('#tv'); setTimeout(() => i.focus(), 50); el.querySelector('#ok').onclick = () => { const v = i.value.trim(); if (v) { if (key === 'unit') setUnit(draft, v); else draft[key] = num ? Number(v) : v; if (key === 'stake') draft.potAmount = 0; } close(); }; }, draw);
    });
    pg.querySelectorAll('[data-step]').forEach(b => b.onclick = () => { const key = b.dataset.step; draft[key] = Math.max(0, (Number(draft[key]) || 0) + Number(b.dataset.by)); pg.querySelector(`[data-k=${key}]`).value = draft[key]; live(); });
    pg.querySelector('[data-potpick]')?.addEventListener('click', () => { if (!Number(draft.potAmount)) draft.potAmount = 10; if ((draft.potEndings || []).length !== 1) draft.potEndings = ['winner']; draw(); });
    pg.querySelectorAll('[data-pamt]').forEach(b => b.onclick = () => { draft.potAmount = Number(b.dataset.pamt); draw(); });
    pg.querySelectorAll('[data-pend]').forEach(b => b.onclick = () => { draft.potEndings = [b.dataset.pend]; draw(); });
    pg.querySelectorAll('[data-stake]').forEach(b => b.onclick = () => { draft.potAmount = 0; draft.stake = b.dataset.stake === 'brag' ? 'Bragging rights' : 'Last place buys dinner'; draw(); });
    pg.querySelector('#send').onclick = async e => { e.target.disabled = true; if (await onSend(draft)) close(); else e.target.disabled = false; };
  };
  const close = () => { pg.classList.add('slideout'); setTimeout(() => pg.remove(), 230); };
  document.body.appendChild(pg); draw();
  if (draft.tpl === 'own') pg.querySelector('.pvname')?.focus({ preventScroll: true });
  return close;
}
function bindTiles(root, onPick) { root.querySelectorAll('[data-tpl]').forEach(b => b.onclick = () => onPick(b.dataset.tpl)); }
const tplTitle = id => id === 'own' ? 'Your own challenge' : TEMPLATES.find(t => t.id === id).t;
const draftToChapter = d => { const { tpl, id, setBy, days, ...rest } = d; return { ...rest, endDate: addDays(d.startDate, (Number(days) || 30) - 1), squares: (d.squares || []).filter(Boolean), unit: d.unit || (d.kind === 'score' ? 'points' : String(d.name || '').toLowerCase()) }; };
function nextMonth() {
  const now = new Date(); const y = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
  const nm = now.getMonth() === 11 ? 0 : now.getMonth() + 1;
  const first = `${y}-${String(nm + 1).padStart(2, '0')}-01`;
  const last = addDays(`${nm === 11 ? y + 1 : y}-${String(nm === 11 ? 1 : nm + 2).padStart(2, '0')}-01`, -1);
  return [first, last];
}

// ---- create ----
function renderCreate() {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  S.newGroup ||= { groupName: '', yourName: '' };
  const g = S.newGroup;
  $app.innerHTML = `<div class="wrap" style="padding-bottom:40px">
    ${top()}
    <div class="h1" style="margin-top:28px">Start from one</div>
    <p class="muted" style="margin-top:10px;font-size:14.5px;line-height:1.5">One shared board for your group. Each friend logs on their own phone, and everyone sees it straight away.</p>
    <div style="margin-top:18px">${tilesHTML()}</div></div>`;
  const open = id => openEditor({
    draft: newDraft(id, { startDate: todayIn(tz) }), title: tplTitle(id), sendLabel: 'Create the group',
    extra: `<div class="olab">Your group</div>
      <input class="oinput" id="gname" value="${esc(g.groupName)}" placeholder="Group name, like Ten-a-Day Club" maxlength="40">
      <input class="oinput" id="yname" value="${esc(g.yourName)}" placeholder="Your name" maxlength="24" style="margin-top:8px">`,
    extraBind: pg => { pg.querySelector('#gname').oninput = e => g.groupName = e.target.value; pg.querySelector('#yname').oninput = e => g.yourName = e.target.value; },
    onSend: async draft => {
      if (!g.groupName.trim() || !g.yourName.trim()) { toast('Group name and your name, please'); return false; }
      try {
        const d = await api('groups', { groupName: g.groupName, yourName: g.yourName, tz, chapter: draftToChapter(draft) });
        setMe(d.group.id, { memberId: d.member.id, token: d.token });
        history.pushState(null, '', '/g/' + d.group.id);
        S.tab = 'group'; route(); toast('Group made. Add your photo, then send the invite.'); return true;
      } catch (err) { toast(err.message); return false; }
    },
  });
  bindTiles($app, open);
  const q = new URLSearchParams(location.search).get('tpl');
  if (q && TEMPLATES.some(t => t.id === q) && !renderCreate.opened) { renderCreate.opened = true; open(q); }
}

// ---- join ----
function renderJoin() {
  const ch = currentChapter(S.group.chapters, S.today);
  const pv = ch && potState(ch, S.members, null);
  $app.innerHTML = `<div class="wrap">${top()}
    <div class="tag" style="margin-top:12vh">You're invited to</div>
    <div class="h1" style="margin-top:8px">${esc(S.group.name)}</div>
    ${ch ? `<div class="glass" style="margin-top:22px"><div class="blobs"><i class="b1"></i><i class="b2"></i></div><div class="gin">
      <div class="tag">${short(ch.startDate)} to ${short(ch.endDate)}</div><div class="h2" style="margin-top:10px">${esc(ch.name)}</div>${ruleChips(ch)}</div></div>` : ''}
    <div class="row" style="margin-top:18px;gap:0">${S.members.slice(0, 8).map((m, i) => `<span style="margin-left:${i ? -8 : 0}px">${av(m, 34)}</span>`).join('')}
      <span class="muted" style="font-size:13px;margin-left:12px">${plural(S.members.length, 'friend')} in</span></div>
    ${pv ? potCard(ch, pv, null, true) : ''}
    ${S.group.closed ? `<div class="plain pad" style="margin-top:26px;font-size:14px;line-height:1.5">This group is closed to new people. Ask a friend in it to open it again.</div><a class="link" href="/?new" style="display:inline-block;margin-top:18px">Start a new group</a>` : `<form id="j" style="margin-top:26px"><label class="field"><span>Your name</span><input name="name" required maxlength="24" autocomplete="given-name"></label>
      <button class="cta" type="submit">Join</button></form>`}</div>`;
  if (S.group.closed) return;
  document.getElementById('j').onsubmit = async e => {
    e.preventDefault(); const btn = e.target.querySelector('button'); btn.disabled = true;
    try {
      if (pv && !pv.fixed && !S.pick) { btn.disabled = false; return toast('Tap how the pot should end first'); }
      const d = await api(`groups/${S.gid}/join`, { name: new FormData(e.target).get('name'), potChapter: ch?.id, potVote: S.pick });
      S.me = { memberId: d.member.id, token: d.token }; setMe(S.gid, S.me);
      S.tab = 'group'; await load(); toast("You're in. Add a photo so friends see you.");
    } catch (err) { toast(err.message); btn.disabled = false; }
  };
  $app.querySelectorAll('[data-end]').forEach(b => b.onclick = () => { S.pick = b.dataset.end; renderJoin(); });
}

// The pot: amount, the endings with their taps, who's in and who has paid.
function potCard(ch, pv, me, joining) {
  pv = { ...pv, currency: esc(pv.currency) };
  const mine = me?.pot?.[ch.id];
  const pick = joining ? S.pick : mine?.vote;
  const most = Math.max(1, ...Object.values(pv.tally));
  const over = S.today > ch.endDate;
  const goes = pv.goesTo && pv.ending !== 'dinner' ? (pv.goesTo.length ? `${pv.goesTo.map(x => nameOf(x)).join(', ')} ${over ? 'get' : 'would get'} ${pv.currency}${fmt(Math.floor(pv.total / pv.goesTo.length))}${pv.goesTo.length > 1 ? ' each' : ''}` : 'Nobody qualifies yet') : pv.ending === 'dinner' ? `${pv.currency}${fmt(pv.total)} goes on a group dinner` : '';
  return `<div class="glass" style="margin-top:16px"><div class="blobs"><i class="b2"></i><i class="b4"></i></div><div class="gin" style="padding:18px">
    <div class="between"><div class="tag">Pot</div><div class="num" style="font-size:24px">${pv.currency}${fmt(pv.total)}</div></div>
    ${pv.fixed ? `<div class="h3" style="margin-top:12px">How it ends</div><div style="font-size:15px;font-weight:500;margin-top:6px">${ENDINGS[pv.ending]}</div>
    <div class="muted" style="font-size:12.5px;margin-top:8px;line-height:1.45">${joining ? `Everyone in the group puts in ${pv.currency}${fmt(pv.amount)}. ` : ''}${goes ? goes + '.' : ''}</div>` : `
    <div class="h3" style="margin-top:12px">${joining ? 'How should it end? Tap one.' : 'How it ends'}</div>
    <div style="margin-top:10px;display:grid;gap:8px">${pv.endings.map(k => `<button class="plain" data-end="${k}" style="position:relative;overflow:hidden;text-align:left;padding:12px 14px;border-radius:14px;${pick === k ? 'border-color:rgba(172,191,205,.7);background:#132433' : ''}">
      <i style="position:absolute;left:0;top:0;bottom:0;width:${pv.tally[k] / most * 100}%;background:rgba(89,150,167,.16)"></i>
      <span class="between" style="position:relative"><span style="font-size:14px;font-weight:${pick === k ? 600 : 500}">${pick === k ? '✓ ' : ''}${ENDINGS[k]}</span><span class="muted" style="font-size:13px">${pv.tally[k]}</span></span></button>`).join('')}</div>
    <div class="muted" style="font-size:12.5px;margin-top:10px;line-height:1.45">${pv.ending ? `Leading: ${ENDINGS[pv.ending]}.` : 'No votes yet.'} Most taps wins. ${goes ? goes + '.' : ''}</div>
    `}
    ${joining ? '' : `<div class="row" style="margin-top:14px;flex-wrap:wrap;gap:6px">${pv.inn.map(m => `<span class="chip row" style="gap:6px;padding:4px 9px 4px 4px">${av(m, 20)}${nameOf(m)} · ${pv.paid.includes(m) ? 'paid' : '<span class="warn">owes</span>'}</span>`).join('')}</div>
    ${mine ? (mine.paid ? `<div class="paidrow"><span class="ppill">✓ Paid ${pv.currency}${fmt(pv.amount)}</span><button class="rpill" id="paid">Undo</button></div>` : `<button class="cta" id="paid" style="margin-top:14px">Mark ${pv.currency}${fmt(pv.amount)} paid</button>`) : pv.fixed && me ? `<button class="cta" id="paid" style="margin-top:14px">Pay ${pv.currency}${fmt(pv.amount)}</button>` : '<div class="muted" style="font-size:12.5px;margin-top:12px">Tap an ending to join the pot.</div>'}`}
  </div></div>`;
}
// Everyone made it: dinner now, or roll it over? Shown after a challenge ends, until the next one ends.
function rollCard(c) {
  const v = rollChoice(c, S.members), mine = meM()?.roll?.[c.id], pot = potFor(S.group.chapters, S.members, c);
  const pill = (k, label, n) => `<button class="${mine === k ? 'pri' : ''}" data-roll="${k}" data-ch="${c.id}">${label} · ${n}</button>`;
  return `<div class="glass" style="margin-top:16px"><div class="blobs"><i class="b2"></i><i class="b3"></i></div><div class="gin" style="padding:18px">
    <div class="tag">${esc(c.name)} · everyone made it</div>
    <div class="h3" style="margin-top:10px">Dinner now, or roll it over?</div>
    <div class="muted" style="font-size:13px;margin-top:6px;line-height:1.45">Nobody owes. Roll over and next month is ${dinners(pot + 1)}. Most taps wins${(() => { const st = S.members.find(m => m.id === c.setBy); return st ? `; if it's a tie, ${st.id === S.me?.memberId ? 'you decide' : `${esc(st.name)} decides`} as the setter` : ''; })()}.</div>
    ${v.tie ? `<div class="muted" style="font-size:12.5px;margin-top:6px">It's a tie, so it goes ${v.choice === 'dinner' ? 'to dinner' : 'to roll over'}${S.members.find(m => m.id === c.setBy)?.roll?.[c.id] ? ', the setter\'s pick' : ' until the setter picks'}.</div>` : ''}
    <div class="lpills" style="grid-template-columns:1fr 1fr;margin-top:14px">${pill('dinner', 'Dinner now', v.dinner)}${pill('roll', 'Roll over', v.roll)}</div></div></div>`;
}
function lastAllMade() {
  const ended = S.group.chapters.filter(c => c.endDate < S.today).sort((a, b) => b.endDate.localeCompare(a.endDate))[0];
  if (!ended || R(ended).kind === 'pool' || (R(ended).kind === 'checkin' && R(ended).scoring === 'best')) return null;
  const next = S.group.chapters.find(c => c.startDate > ended.endDate);
  if (next && S.today > next.endDate) return null;
  return outcome(ended, S.members, ended.endDate).allMade ? ended : null;
}
function bindPot(ch) {
  $app.querySelectorAll('[data-roll]').forEach(b => b.onclick = () => post('roll', { chapterId: b.dataset.ch, vote: meM()?.roll?.[b.dataset.ch] === b.dataset.roll ? null : b.dataset.roll }));
  $app.querySelectorAll('[data-end]').forEach(b => b.onclick = () => post('pot', { chapterId: ch.id, vote: meM().pot?.[ch.id]?.vote === b.dataset.end ? null : b.dataset.end }));
  const p = document.getElementById('paid'); if (p) p.onclick = () => post('pot', { chapterId: ch.id, paid: !meM().pot?.[ch.id]?.paid });
}

// ---- today ----
function renderToday() {
  const ch = currentChapter(S.group.chapters, S.today);
  const me = meM();
  if (!ch) { $app.innerHTML = `<div class="wrap">${top()}<p class="muted" style="margin-top:30px">No challenge yet.</p></div>${tabs()}`; return bindTabs(); }
  let html;
  if (S.today < ch.startDate) html = viewBefore(ch);
  else if (S.today > ch.endDate) html = viewOver(ch, me);
  else html = ({ count: viewCount, checkin: viewCheckin, best: viewCheckin, score: viewScore, pool: viewPool, bingo: viewBingo })[kindKey(ch)](ch, me);
  $app.innerHTML = `<div class="wrap">${top(ch)}${html}</div>${tabs()}`;
  // The week strip sits just under today's numbers.
  if (S.today >= ch.startDate && S.today <= ch.endDate && kindKey(ch) !== 'bingo') {
    const box = document.createElement('div'); box.className = 'calbox'; box.innerHTML = calendarHTML(ch);
    const t = $app.querySelector('.wrap .tiles'); if (t) t.after(box); else $app.querySelector('.wrap').append(box);
    bindCal();
    dayTiles(ch);
  }
  bindTabs(); bindDay();
  bindToday?.(ch, me); bindToday = null; bindPot(ch);
  const inv = document.getElementById('inv'); if (inv) inv.onclick = shareInvite;
  const nx = document.getElementById('next'); if (nx) nx.onclick = () => { S.tab = 'group'; render(); setTimeout(() => document.getElementById('nextform')?.scrollIntoView({ behavior: 'smooth' }), 50); };
}
let bindToday = null;

function viewBefore(ch) {
  const left = daysBetween(S.today, ch.startDate), r = R(ch), p = peak(ch);
  const preview = r.kind === 'count' ? climb(ch, memberStats(ch, { id: '', name: '' }, addDays(ch.startDate, -1)), []) : '';
  return `<div class="h1" style="margin-top:26px">Starts in<br>${plural(left, 'day')}</div>
    <div class="glass" style="margin-top:20px"><div class="blobs"><i class="b3"></i><i class="b4"></i></div><div class="gin">
      <div class="tag">${nice(ch.startDate)} to ${nice(ch.endDate)}</div><div class="h2" style="margin-top:10px">${esc(ch.name)}</div>
      <div class="muted" style="font-size:13px;margin-top:6px">${KLABEL[kindKey(ch)]}${r.kind === 'count' ? ` · peaks at ${fmt(p.peak)} · ${fmt(p.total)} in all` : ''}</div>${ruleChips(ch)}</div></div>
    ${preview ? `<div class="sec"><div class="h3">Climb</div><span class="dim" style="font-size:12px">Day 1 to ${periods(ch).length}</span></div>${preview}` : ''}
    <div class="row" style="margin-top:22px;gap:0">${S.members.slice(0, 8).map((m, i) => `<span style="margin-left:${i ? -8 : 0}px">${av(m, 34)}</span>`).join('')}<span class="muted" style="font-size:13px;margin-left:12px">${plural(S.members.length, 'friend')} in so far</span></div>
    ${potState(ch, S.members, null) ? potCard(ch, potState(ch, S.members, null), meM()) : ''}
    <button class="cta" id="inv" style="margin-top:20px">${I.share} Invite friends</button>`;
}

function viewOver(ch, me) {
  const out = outcome(ch, S.members, ch.endDate), r = R(ch);
  const st = out.rows.find(x => x.id === me.id) || {};
  const pot = potFor(S.group.chapters, S.members, ch);
  const who = nextSetter(S.group.chapters, S.members, S.today);
  const upcoming = S.group.chapters.some(c => c.startDate > S.today);
  let line;
  if (r.kind === 'pool') line = out.poolDone ? `Goal reached. ${fmt(out.poolTotal)} of ${fmt(r.goal)} ${esc(r.unit)}.` : `${fmt(out.poolTotal)} of ${fmt(r.goal)}. ${out.owes ? '' : ''}Not quite.`;
  else if (out.owes) line = `${esc(out.owes.name)} buys ${dinners(pot)}.`;
  else if (out.allMade) line = out.groupDinner ? 'Everyone made it. Dinner together.' : 'Everyone made it. Vote below: dinner now or roll over.';
  else line = out.winner ? `${esc(out.winner.name)} wins.` : 'It ended level.';
  const canSet = !upcoming && (!who.id || who.id === me.id);
  return `<div class="h1" style="margin-top:26px">${esc(ch.name)} is done</div>
    <div class="glass" style="margin-top:20px"><div class="blobs"><i class="b1"></i><i class="b3"></i></div><div class="gin">
      <div class="tag">Finished ${short(ch.endDate)}</div>
      <div class="h2" style="margin-top:12px">${line}</div>
      ${out.winner && r.kind !== 'count' ? `<div class="row" style="margin-top:14px">${av(out.winner, 40)}<div><div class="nm">${nameOf(out.winner)}</div><div class="sub">${scoreText(ch, out.winner)}</div></div></div>` : ''}
      ${out.pot ? `<div class="muted" style="font-size:13px;margin-top:12px">Slip pot: ${money(ch, out.pot)} from ${plural(out.slips, 'slip')}.</div>` : ''}</div></div>
    ${lastAllMade()?.id === ch.id ? rollCard(ch) : ''}
    <div class="tiles">${glassTile(I.arrow, scoreText(ch, st, true), 'You', 0)}${glassTile(st.best || 0, plural(st.best || 0, periodWord(ch)), 'Best streak', 1)}</div>
    ${upcoming ? '' : canSet ? `<button class="cta" id="next" style="margin-top:18px">Set the next challenge</button>` : `<div class="plain pad" style="margin-top:18px;font-size:14px">${who.pending ? 'The winner picks the next one.' : `${esc(who.name)} picks the next one.`}</div>`}`;
}

// A staircase of the month's targets with friends pinned at today's progress.
function climb(ch, myStats, pins) {
  const days = myStats.days, maxT = Math.max(...days.map(d => d.target || 0), 1), n = days.length;
  const bars = days.map(d => `<i class="${!d.future && !d.before ? 'past' : ''}" style="height:${Math.max(3, (d.target || 0) / maxT * 100).toFixed(1)}%"></i>`).join('');
  const H = 330, BH = H * .6, placed = [];
  const pinHtml = pins.sort((a, b) => b.f - a.f).map(p => {
    let x = 9 + p.f * 82;
    const idx = Math.min(n - 1, Math.max(0, Math.round((x - 0) / 100 * n - .5)));
    const y = (days[idx]?.target || 0) / maxT * BH + 6;
    const hit = cx => placed.some(q => Math.abs(q.x - cx) < 19 && Math.abs(q.y - y) < 80);
    for (const d of [0, -19, 19, -38, 38, -57, 57]) { const cx = x + d; if (cx >= 9 && cx <= 91 && !hit(cx)) { x = cx; break; } }
    placed.push({ x, y });
    return `<div class="pin" style="left:${x}%;bottom:${y}px;transform:translateX(-50%)">${av(p.m, 46, p.me ? 'ring' : '')}<div class="n">${p.me ? 'You' : esc(p.m.name)}</div><div class="s">${p.s}</div></div>`;
  }).join('');
  return `<div class="climb" style="height:${H}px"><div class="bars" style="height:${BH}px">${bars}</div>${pinHtml}</div>`;
}

// Who's done: each friend's photo inside a ring that fills up to today's target, like activity rings. Tick when done.
function rings(pins) {
  const R2 = 38, C = 2 * Math.PI * R2, rank = p => p.rest ? -1 : p.f;
  return `<div class="rings">${pins.sort((a, b) => rank(b) - rank(a)).map(p => `<div class="rg"><div class="rw">
    <svg viewBox="0 0 84 84"><circle cx="42" cy="42" r="${R2}" fill="none" stroke="#16252c" stroke-width="6" ${p.rest ? 'stroke-dasharray="3 6"' : ''}/>
    ${p.rest ? '' : `<circle cx="42" cy="42" r="${R2}" fill="none" stroke="${p.f >= 1 ? '#acc6cd' : '#4a9ca6'}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(C * Math.max(p.f, .02)).toFixed(1)} ${C.toFixed(1)}"/>`}</svg>
    ${av(p.m, 62)}${p.f >= 1 ? '<span class="ck">✓</span>' : ''}</div>
    <div class="nm">${p.me ? 'You' : esc(p.m.name)}</div><div class="st">${p.s}</div></div>`).join('')}</div>`;
}
function viewCount(ch, me) {
  const P = selPeriod(ch), stats = memberStats(ch, me, S.today, S.members);
  const row = stats.days.find(d => d.key === P.sel.key) || {};
  const target = row.target || 0, count = row.count || 0, left = Math.max(0, target - count);
  const pins = S.members.map(m => {
    const r = memberStats(ch, m, S.today, S.members).days.find(d => d.key === P.sel.key) || {};
    const f = r.landing ? 0 : r.met ? 1 : Math.min(1, r.target ? (r.count || 0) / r.target : 0);
    return { m, me: m.id === me.id, f, rest: !!r.landing, s: r.landing ? 'Rest day' : r.met ? 'Done' : `${fmt(r.count || 0)} of ${fmt(r.target)}` };
  });
  bindToday = () => {
    const date = P.sel.key;
    $app.querySelectorAll('[data-add]').forEach(b => b.onclick = () => setCount(ch, date, count + Number(b.dataset.add)));
    const all = document.getElementById('all'); if (all) all.onclick = () => setCount(ch, date, Math.max(count, target));
    // "Other": a small picker for today's total, so you can add any amount or fix a mistake.
    const ex = document.getElementById('exact'); if (ex) ex.onclick = () => sheet(`<div class="h3">${cap(esc(R(ch).unit))} ${whenWord(ch, P.isCur)}</div><div class="sub" style="margin-top:4px">Set your total. Target is ${fmt(target)}.</div>
      <div class="stepr" style="margin-top:14px"><button type="button" class="pm" data-by="-5">−</button><input id="tv" type="number" inputmode="numeric" min="0" value="${count}"><button type="button" class="pm" data-by="5">+</button></div>
      <div class="lpills" style="margin-top:12px">${[-1, 1, 15, 50].map(b => `<button data-by="${b}">${b > 0 ? '+' : '−'}${Math.abs(b)}</button>`).join('')}</div>
      <button class="cta" id="ok" style="margin-top:14px">Save</button>`, (el, close) => {
        const i = el.querySelector('#tv');
        el.querySelectorAll('[data-by]').forEach(b => b.onclick = () => { i.value = Math.max(0, (Number(i.value) || 0) + Number(b.dataset.by)); });
        el.querySelector('#ok').onclick = () => { const n = Math.round(Number(i.value)); if (!Number.isFinite(n) || n < 0) return toast('That is not a number'); close(); if (n !== count) setCount(ch, date, n); };
      }, () => {});
    const ld = document.getElementById('landing'); if (ld) ld.onclick = () => toggleLanding(ch, date, !row.landing, stats.landingsLeft);
  };
  return `
    <div class="tiles">${glassTile(row.n || '', row.landing ? 'Rest' : fmt(target), row.landing ? `day ${row.n}, streak safe` : cap(`${esc(R(ch).unit)} ${whenWord(ch, P.isCur)}`), 0)}${glassTile(I.arrow, stats.streak, `Day streak`, 1)}</div>
    ${periodSwitch(ch, P)}
    ${row.landing ? `<div class="lrest"><span class="muted" style="font-size:14px">${cap(restWord(ch))} ${whenWord(ch, P.isCur)}. Streak safe.</span><button class="rpill" id="landing">Undo ${restWord(ch)}</button></div>` : `
    <div class="between" style="margin-top:20px;align-items:flex-end"><div class="lnum">${fmt(count)} <span>of ${fmt(target)}</span></div><span class="muted" style="font-size:14px;margin-bottom:4px">${left ? `${fmt(left)} to go` : 'Done'}</span></div>
    <div class="bar" style="margin-top:12px"><i style="width:${Math.min(100, target ? count / target * 100 : 0)}%"></i></div>
    <div class="olab">Add</div><div class="lpills"><button data-add="10">+10</button><button data-add="25">+25</button><button class="pri" id="all" ${left ? '' : 'disabled'}>${left ? `All ${fmt(left)}` : 'All done'}</button><button id="exact">Other</button></div>
    ${R(ch).buffers ? `<div class="lrest"><span class="muted" style="font-size:13px">Not today?</span><button class="rpill" id="landing" ${stats.landingsLeft ? '' : 'disabled'}>${stats.landingsLeft ? `${cap(restWord(ch))} · ${stats.landingsLeft} left` : `No ${restWord(ch)}s left`}</button></div>` : ''}`}
    <div class="sec"><div class="h2">Who's done<br>${whenWord(ch, P.isCur)}</div><span class="sel">${short(P.sel.key)}</span></div>
    ${rings(pins)}`;
}
async function setCount(ch, date, count) {
  const me = meM(); me.logs ||= {}; me.logs[ch.id] ||= {}; me.logs[ch.id][date] = count; render();
  await post('log', { chapterId: ch.id, date, count });
}
async function toggleLanding(ch, key, on, left) {
  if (on && !left) return toast(`No ${restWord(ch)}s left`);
  if (on && !confirm(`Use a ${restWord(ch)}? Your streak stays safe.`)) return;
  await post('landing', { chapterId: ch.id, period: key, on });
}

// ---- check-in and best-entry challenges ----
function entryTile(m, ci, corner, attrs = '') {
  const style = ci.photo ? `background-image:url(${photoUrl(ci.photo)})` : '';
  return `<button class="ph ${ci.photo ? '' : 'note'}" style="${style}" ${attrs}>${ci.photo ? '' : `<div class="txt">${esc(ci.note || 'Done')}</div>`}
    ${corner ? `<span class="corner">${corner}</span>` : ''}<span class="who">${av(m, 24)}${nameOf(m)}</span></button>`;
}
function postForm(ch, label, placeholder) {
  const r = R(ch);
  return `<form id="ciform" style="margin-top:16px">
    <label class="drop" id="phlabel"><input type="file" accept="image/*" id="ciphoto" hidden>${I.cam}<span id="phtext">${r.proof === 'photo' ? 'Add a photo' : 'Add a photo (optional)'}</span></label>
    <textarea class="in" id="cinote" maxlength="280" placeholder="${esc(placeholder)}" style="margin-top:10px;min-height:70px;resize:vertical"></textarea>
    <button class="cta" type="submit" style="margin-top:10px">${label}</button></form>`;
}
function wirePostForm(ch, key, after) {
  const form = document.getElementById('ciform'); if (!form) return;
  let photo = null;
  document.getElementById('ciphoto').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    const t = document.getElementById('phtext'); t.textContent = 'Getting photo ready…';
    try { photo = await shrink(f); const lab = document.getElementById('phlabel'); lab.style.backgroundImage = `url(${photo})`; lab.style.height = '240px'; lab.style.borderStyle = 'solid'; lab.querySelector('svg')?.remove(); t.textContent = ''; }
    catch { t.textContent = 'That photo did not work. Try another?'; }
  };
  form.onsubmit = async e => {
    e.preventDefault();
    if (R(ch).proof === 'photo' && !photo) return toast('This one needs a photo');
    const btn = form.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'Posting…';
    const ok = await post('checkin', { chapterId: ch.id, period: key, note: document.getElementById('cinote').value, photo });
    if (ok) after?.(); else { btn.disabled = false; btn.textContent = 'Try again'; }
  };
}
function viewCheckin(ch, me) {
  const r = R(ch), best = r.scoring === 'best', P = selPeriod(ch);
  const stats = memberStats(ch, me, S.today, S.members);
  const row = stats.days.find(d => d.key === P.sel.key) || {};
  const mine = row.checkin, key = P.sel.key, when = whenWord(ch, P.isCur);
  const myFav = me.votes?.[ch.id]?.['fav|' + key];
  const status = row.landing ? 'Resting' : mine ? (best ? 'Posted' : row.votes?.counts ? 'Done' : 'Disputed') : 'Not yet';
  let mineHtml;
  if (row.landing) mineHtml = `<div class="plain pad" style="margin-top:16px"><div class="h3">Resting</div><div class="muted" style="font-size:13.5px;margin-top:6px">You used a ${restWord(ch)}. Your streak is safe.</div><button class="link" id="landing" style="margin-top:10px">Undo</button></div>`;
  else if (mine) {
    const v = votesFor(ch, me.id, key, S.members);
    mineHtml = `<div class="glass" style="margin-top:16px">${mine.photo ? `<img src="${photoUrl(mine.photo)}" style="display:block;width:100%;max-height:360px;object-fit:cover">` : ''}
      <div class="pad" style="position:relative">${mine.note ? `<div style="font-size:15px;line-height:1.45">${esc(mine.note)}</div>` : ''}
      <div class="between" style="margin-top:${mine.note ? 10 : 0}px"><span class="muted" style="font-size:12.5px">${best ? (favsFor(ch, me.id, key, S.members) ? `${plural(favsFor(ch, me.id, key, S.members), 'friend')} picked yours` : 'Friends pick their favourite') : v.no > v.yes ? `<span class="warn">${plural(v.no, 'friend')} say it doesn't count</span>` : v.yes ? `${plural(v.yes, 'friend')} say it counts` : 'Friends can say if it counts'}</span>
      <span class="row" style="gap:14px"><button class="link" id="ciedit">Edit</button><button class="link" id="ciremove" style="color:var(--muted)">Remove</button></span></div></div></div>`;
  } else mineHtml = postForm(ch, best ? 'Post my entry' : r.cadence === 'daily' ? 'I did it' : 'Check in', best ? 'Tell them about it' : 'How did it go? (optional)')
    + (r.buffers ? `<button class="link" id="landing" style="margin-top:12px">${stats.landingsLeft ? `Use a ${restWord(ch)} (${stats.landingsLeft} left)` : `No ${restWord(ch)}s left`}</button>` : '');
  const others = S.members.filter(m => m.id !== me.id).map(m => ({ m, r: memberStats(ch, m, S.today, S.members).days.find(d => d.key === key) || {} }));
  const grid = others.map(({ m, r: x }) => {
    if (x.checkin) {
      const corner = best ? (myFav === m.id ? 'Your pick' : x.favs ? `★ ${x.favs}` : '') : (x.votes?.counts ? '' : 'Disputed');
      return entryTile(m, x.checkin, corner, `data-open="${m.id}"`);
    }
    return `<div class="ph empty"><div class="mid">${av(m, 40, 'faded')}<span>${esc(m.name)} · ${x.landing ? 'resting' : 'not yet'}</span></div></div>`;
  }).join('');
  bindToday = () => {
    const ld = document.getElementById('landing'); if (ld) ld.onclick = () => toggleLanding(ch, key, !row.landing, stats.landingsLeft);
    const rm = document.getElementById('ciremove'); if (rm) rm.onclick = () => { if (confirm('Remove your post?')) post('checkin', { chapterId: ch.id, period: key, remove: true }); };
    const ed = document.getElementById('ciedit'); if (ed) ed.onclick = () => { const n = prompt('Your note', mine.note || ''); if (n !== null) post('checkin', { chapterId: ch.id, period: key, note: n }); };
    wirePostForm(ch, key);
    $app.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openEntry(ch, key, b.dataset.open));
  };
  return `
    <div class="tiles">${glassTile(P.sel.n, status, `${periodLabel(ch, P.sel, P.ps)} · ${when}`, 0)}${best ? glassTile('★', stats.wins, cap(plural(stats.wins, 'win').replace(/^\d+ /, '') + ' so far'), 1) : glassTile(I.arrow, stats.streak, `${periodWord(ch)} streak`, 1)}</div>
    ${periodSwitch(ch, P)}
    ${mineHtml}
    <div class="sec"><div class="h2">${best ? 'Entries' : `Friends<br>${when}`}</div>${best ? `<span class="sel">${myFav ? 'You picked one' : 'Tap to pick'}</span>` : ''}</div>
    <div class="photos">${grid || '<p class="muted" style="font-size:13.5px">Invite friends from the Group tab.</p>'}</div>
    ${r.cadence !== 'monthly' ? `<div class="sec"><div class="h3">Your ${r.cadence === 'weekly' ? 'weeks' : 'month'}</div><span class="dim" style="font-size:12px">${stats.landingsLeft} ${restWord(ch)}${stats.landingsLeft === 1 ? '' : 's'} left</span></div>${dots(stats, r.cadence === 'weekly')}` : ''}`;
}
function openEntry(ch, key, targetId) {
  const r = R(ch), best = r.scoring === 'best', m = S.members.find(x => x.id === targetId), me = meM();
  const ci = m?.checkins?.[ch.id]?.[key]; if (!ci) return;
  const draw = () => {
    const me2 = meM();
    const v = votesFor(ch, m.id, key, S.members), my = me2.votes?.[ch.id]?.[m.id + '|' + key], fav = me2.votes?.[ch.id]?.['fav|' + key];
    return `<div class="row">${av(m, 40)}<div class="grow"><div class="nm">${esc(m.name)}</div><div class="sub">${timeAgo(ci.at)}</div></div></div>
      ${ci.photo ? `<img class="big" src="${photoUrl(ci.photo)}" style="margin-top:14px">` : ''}
      ${ci.note ? `<div style="font-size:15.5px;line-height:1.45;margin-top:12px">${esc(ci.note)}</div>` : ''}
      ${best ? `<button class="${fav === m.id ? 'lb full' : 'cta'}" id="fav" style="margin-top:16px">${fav === m.id ? 'Your pick · tap to undo' : `Pick as the best ${whenWord(ch, true).replace('this ', '').replace('today', 'today')}`}</button>
        <div class="muted" style="font-size:12.5px;margin-top:10px;text-align:center">${plural(favsFor(ch, m.id, key, S.members), 'friend')} picked this</div>`
        : `<div class="grid2" style="margin-top:16px"><button class="${my === 'yes' ? 'cta' : 'lb'}" data-v="yes">Counts${v.yes ? ` · ${v.yes}` : ''}</button><button class="${my === 'no' ? 'cta' : 'lb'}" data-v="no">Doesn't count${v.no ? ` · ${v.no}` : ''}</button></div>`}`;
  };
  const bind = (el, close) => {
    el.querySelectorAll('[data-v]').forEach(b => b.onclick = async () => { const cur = meM().votes?.[ch.id]?.[m.id + '|' + key]; await vote({ chapterId: ch.id, period: key, targetId: m.id, vote: cur === b.dataset.v ? null : b.dataset.v }); el.innerHTML = '<div class="grab"></div>' + draw(); bind(el, close); });
    const f = el.querySelector('#fav'); if (f) f.onclick = async () => { const cur = meM().votes?.[ch.id]?.['fav|' + key]; await vote({ chapterId: ch.id, period: key, targetId: m.id, fav: cur === m.id ? null : m.id }); close(); };
  };
  sheet(draw(), bind);
}
async function vote(body) {
  S.busy = true;
  try { const d = await api(`groups/${S.gid}/vote`, { ...S.me, ...body }); patchMe(d.member); }
  catch (e) { toast(e.message); } finally { S.busy = false; }
}

// ---- score ----
function viewScore(ch, me) {
  const r = R(ch), P = selPeriod(ch), key = P.sel.key, when = whenWord(ch, P.isCur);
  const stats = memberStats(ch, me, S.today, S.members);
  const row = stats.days.find(d => d.key === key) || {};
  const list = S.members.map(m => ({ m, x: memberStats(ch, m, S.today, S.members).days.find(d => d.key === key) || {} }))
    .sort((a, b) => (a.x.count == null) - (b.x.count == null) || (r.better === 'low' ? a.x.count - b.x.count : b.x.count - a.x.count));
  bindToday = () => {
    const f = document.getElementById('scoreform');
    if (f) f.onsubmit = e => { e.preventDefault(); const v = Number(f.v.value); if (f.v.value === '' || !Number.isFinite(v)) return toast('Type a number'); post('log', { chapterId: ch.id, period: key, count: v }); };
    const c = document.getElementById('clear'); if (c) c.onclick = () => post('log', { chapterId: ch.id, period: key, clear: true });
    const ld = document.getElementById('landing'); if (ld) ld.onclick = () => toggleLanding(ch, key, !row.landing, stats.landingsLeft);
  };
  return `
    <div class="tiles">${glassTile(P.sel.n, row.landing ? 'Rest' : fmt(row.count), `Your ${esc(r.unit)} ${when}`, 0)}${glassTile(r.better === 'low' ? '↓' : '↑', fmt(stats.avg == null ? null : Math.round(stats.avg * 10) / 10), `Your average · ${r.better === 'low' ? 'lowest' : 'highest'} wins`, 1)}</div>
    ${periodSwitch(ch, P)}
    ${row.landing ? `<div class="plain pad" style="margin-top:16px"><div class="h3">Resting</div><button class="link" id="landing" style="margin-top:8px">Undo</button></div>` : `
    <form id="scoreform" style="display:grid;grid-template-columns:1fr 130px;gap:10px;margin-top:18px">
      <input class="in" name="v" type="number" step="any" inputmode="decimal" placeholder="Your ${esc(r.unit)}" value="${row.count ?? ''}"><button class="cta" type="submit">${row.count == null ? 'Save' : 'Update'}</button></form>
    <div class="between" style="margin-top:12px">${row.count != null ? '<button class="link" id="clear">Clear</button>' : '<span></span>'}${r.buffers ? `<button class="link" id="landing">${stats.landingsLeft ? `${cap(restWord(ch))} (${stats.landingsLeft} left)` : `No ${restWord(ch)}s left`}</button>` : ''}</div>`}
    <div class="sec"><div class="h2">${when[0].toUpperCase() + when.slice(1)}</div><span class="sel">${r.better === 'low' ? 'Lowest first' : 'Highest first'}</span></div>
    <div class="list">${list.map(({ m, x }) => `<div>${av(m, 42, m.id === me.id ? 'ring' : '')}<div class="grow"><div class="nm">${nameOf(m)}</div><div class="sub">${x.landing ? 'Resting' : x.count == null ? 'Not yet' : cap(esc(r.unit))}${(() => { const a = memberStats(ch, m, S.today, S.members).avg; return a == null ? '' : ` · average ${fmt(Math.round(a * 10) / 10)}`; })()}</div></div><div class="num" style="font-size:22px">${x.count == null ? '<span class="dim">–</span>' : fmt(x.count)}</div></div>`).join('')}</div>`;
}
const timeLabel = ch => esc(R(ch).unit);

// ---- group pool ----
function viewPool(ch, me) {
  const r = R(ch), P = selPeriod(ch), key = P.sel.key, when = whenWord(ch, P.isCur);
  const out = outcome(ch, S.members, S.today);
  const stats = out.rows.find(x => x.id === me.id) || {};
  const row = stats.days?.find(d => d.key === key) || {};
  const pct = Math.min(100, r.goal ? out.poolTotal / r.goal * 100 : 0);
  const daysLeft = daysBetween(S.today, ch.endDate) + 1;
  bindToday = () => {
    const f = document.getElementById('poolform');
    f.onsubmit = e => { e.preventDefault(); const v = Number(f.v.value); if (!v || !Number.isFinite(v)) return toast('Type an amount'); post('log', { chapterId: ch.id, period: key, count: (row.count || 0) + v }); };
    const c = document.getElementById('clear'); if (c) c.onclick = () => { if (confirm(`Clear your ${fmt(row.count)} ${r.unit} ${when}?`)) post('log', { chapterId: ch.id, period: key, clear: true }); };
  };
  return `
    <div class="glass" style="margin-top:18px"><div class="blobs"><i class="b1"></i><i class="b2"></i><i class="b4"></i></div><div class="gin">
      <div class="tag">Together · ${plural(daysLeft, 'day')} left</div>
      <div class="row" style="align-items:baseline;gap:8px;margin-top:22px"><span class="num" style="font-size:44px">${fmt(out.poolTotal)}</span><span class="muted">of ${fmt(r.goal)} ${esc(r.unit)}</span></div>
      <div class="bar" style="margin-top:12px"><i style="width:${pct}%"></i></div>
      <div class="muted" style="font-size:13px;margin-top:10px">${out.poolDone ? 'Goal reached. Keep going.' : `${fmt(Math.max(0, r.goal - out.poolTotal))} to go`}</div></div></div>
    ${periodSwitch(ch, P)}
    <form id="poolform" style="display:grid;grid-template-columns:1fr 130px;gap:10px;margin-top:18px">
      <input class="in" name="v" type="number" step="any" inputmode="decimal" placeholder="Add ${esc(r.unit)}"><button class="cta" type="submit">Add</button></form>
    <div class="between" style="margin-top:12px"><span class="muted" style="font-size:13px">You added ${fmt(row.count || 0)} ${when}</span>${row.count ? '<button class="link" id="clear">Clear</button>' : ''}</div>
    <div class="sec"><div class="h2">Who added<br>what</div></div>
    <div class="list">${out.rows.map(x => `<div>${av(S.members.find(m => m.id === x.id), 42, x.id === me.id ? 'ring' : '')}<div class="grow"><div class="nm">${nameOf(x)}</div><div class="bar" style="margin-top:7px"><i style="width:${out.poolTotal ? x.total / out.poolTotal * 100 : 0}%"></i></div></div><div class="num" style="font-size:20px;min-width:60px;text-align:right">${fmt(x.total)}</div></div>`).join('')}</div>`;
}

// ---- bingo ----
function board(ch, s, small) {
  const side = Math.round(Math.sqrt(s.squares.length)) || 1;
  return `<div class="bingo" style="grid-template-columns:repeat(${side},1fr);${small ? 'gap:3px;width:54px' : ''}">${s.squares.map(q => small
    ? `<i style="aspect-ratio:1;border-radius:3px;background:${q.done ? 'var(--steel)' : 'rgba(255,255,255,.08)'}"></i>`
    : `<button class="sq ${q.done ? 'done' : ''} ${q.done && !q.checkin?.photo ? 'nophoto' : ''}" data-sq="${q.i}" style="${q.checkin?.photo ? `background-image:url(${photoUrl(q.checkin.photo)})` : ''}">${q.done ? '<span class="ck">✓</span>' : ''}<span>${esc(q.text)}</span></button>`).join('')}</div>`;
}
function viewBingo(ch, me) {
  const out = outcome(ch, S.members, S.today);
  const s = out.rows.find(x => x.id === me.id);
  bindToday = () => $app.querySelectorAll('[data-sq]').forEach(b => b.onclick = () => openSquare(ch, Number(b.dataset.sq)));
  return `
    <div class="tiles">${glassTile(R(ch).squares.length, `${s.total} of ${s.squares.length}`, 'Squares done', 0)}${glassTile(I.arrow, s.lines, cap(plural(s.lines, 'line').replace(/^\d+ /, '')), 1)}</div>
    <div class="sec"><div class="h2">Your board</div><span class="sel">Until ${short(ch.endDate)}</span></div>
    ${board(ch, s)}
    <div class="sec"><div class="h2">Everyone</div></div>
    <div class="list">${out.rows.map(x => `<div>${av(S.members.find(m => m.id === x.id), 42, x.id === me.id ? 'ring' : '')}<div class="grow"><div class="nm">${nameOf(x)}</div><div class="sub">${plural(x.total, 'square')} · ${plural(x.lines, 'line')}</div></div>${board(ch, x, true)}</div>`).join('')}</div>`;
}
function openSquare(ch, i) {
  const me = meM(), key = 'b' + i, text = R(ch).squares[i], ci = me.checkins?.[ch.id]?.[key];
  if (ci) {
    const v = votesFor(ch, me.id, key, S.members);
    sheet(`<div class="tag">Square ${i + 1}</div><div class="h2" style="margin-top:8px">${esc(text)}</div>
      ${ci.photo ? `<img class="big" src="${photoUrl(ci.photo)}" style="margin-top:14px">` : ''}${ci.note ? `<div style="margin-top:12px;font-size:15px">${esc(ci.note)}</div>` : ''}
      <div class="muted" style="font-size:12.5px;margin-top:12px">${v.no > v.yes ? `<span class="warn">${plural(v.no, 'friend')} say it doesn't count</span>` : 'Ticked off'}</div>
      <button class="lb full" id="rm" style="margin-top:16px">Untick this square</button>`, (el, close) => {
      el.querySelector('#rm').onclick = async () => { await post('checkin', { chapterId: ch.id, period: key, remove: true }); close(); };
    });
    return;
  }
  sheet(`<div class="tag">Square ${i + 1}</div><div class="h2" style="margin-top:8px">${esc(text)}</div>${postForm(ch, 'Tick it off', 'Where, when, who with? (optional)')}`, (el, close) => wirePostForm(ch, key, close));
}

// ---- the table ----
function scoreText(ch, x, short) {
  const r = R(ch), k = kindKey(ch);
  if (!x || x.total == null) return '–';
  if (k === 'best') return short ? plural(x.wins, 'win') : `${plural(x.wins, 'win')} · ${plural(x.favs, 'pick')}`;
  if (k === 'pool') return `${fmt(x.total)} ${esc(r.unit)}`;
  if (k === 'bingo') return short ? `${x.total} squares` : `${plural(x.total, 'square')} · ${plural(x.lines, 'line')}`;
  if (k === 'score') return x.avg == null ? 'no entries' : `avg ${fmt(Math.round(x.avg * 10) / 10)} ${esc(r.unit)}`;
  if (k === 'checkin') return short ? `${x.total} done` : `${plural(x.total, 'check-in')}`;
  return `${fmt(x.total)} ${esc(r.unit)}`;
}
function bigNumber(ch, x) {
  const k = kindKey(ch);
  if (k === 'best') return x.wins; if (k === 'bingo') return x.total; if (k === 'score') return x.avg == null ? '–' : fmt(Math.round(x.avg * 10) / 10);
  return fmt(x.total);
}
// ---- day by day: tap a date, switch between friends ----
// A tapped day (or friend) takes over the two tiles at the top: what was due that day, and what got done.
function dayTiles(ch) {
  if (kindKey(ch) !== 'count' || R(ch).cadence !== 'daily') return;
  const who = S.members.some(m => m.id === S.calWho) ? S.calWho : S.me.memberId, dt = S.calDate || S.today;
  if (dt === S.today && who === S.me.memberId) return;
  const m = S.members.find(x => x.id === who), d = memberStats(ch, m, S.today, S.members).days.find(x => x.key === dt);
  const tiles = $app.querySelector('.wrap .tiles'); if (!d || !tiles) return;
  const u = esc(R(ch).unit), whoS = who === S.me.memberId ? 'You' : esc(m.name), day = short(dt);
  const due = d.landing ? 'Rest' : fmt(d.target || 0);
  const done = d.future ? '–' : d.before ? '–' : d.landing ? fmt(d.count || 0) : fmt(d.count || 0);
  const doneL = d.future ? 'Not yet' : d.before ? 'Not in the group yet' : d.landing ? 'Rest day' : d.met ? 'Done' : d.today ? `${fmt(Math.max(0, d.target - (d.count || 0)))} to go` : 'Missed';
  tiles.innerHTML = glassTile(d.n || '', due, d.landing ? `Rest day, ${day}` : `${cap(u)} due ${day}`, 0) + glassTile('✓', done, doneL, 1);
}
function calRows(ch) { const m = {}; for (const x of S.members) m[x.id] = Object.fromEntries(memberStats(ch, x, S.today, S.members).days.map(d => [d.key || d.date, d])); return m; }
function calCell(ch, d) {
  const k = kindKey(ch);
  if (!d || d.future) return { v: '', c: 'fut' };
  if (d.before) return { v: '–', c: 'fut' };
  if (d.landing) return { v: 'Rest', c: 'rest' };
  const past = !d.today;
  if (k === 'count') return { v: fmt(d.count || 0), c: d.met ? 'ok' : past ? 'miss' : '' };
  if (k === 'best') return { v: d.checkin ? (d.won ? '★' : '✓') : '·', c: d.checkin ? 'ok' : past ? 'miss' : '' };
  if (k === 'checkin') return { v: d.met ? '✓' : d.checkin ? '?' : past ? '✗' : '·', c: d.met ? 'ok' : past ? 'miss' : '' };
  return { v: d.count == null ? '·' : fmt(d.count), c: d.count != null ? 'ok' : past && k === 'score' ? 'miss' : '' };
}
function calText(ch, d) {
  const k = kindKey(ch), r = R(ch);
  if (!d || d.future) return 'Not yet'; if (d.before) return 'Not in the group yet'; if (d.landing) return `${cap(restWord(ch))}${d.count ? ` · ${fmt(d.count)} ${esc(r.unit)}` : ''}`;
  if (k === 'count') return `${fmt(d.count || 0)} of ${fmt(d.target)} ${esc(r.unit)}`;
  if (k === 'best') return d.checkin ? (d.won ? 'Posted · won' : `Posted · ${plural(d.favs || 0, 'pick')}`) : d.today ? 'Not posted yet' : 'Missed';
  if (k === 'checkin') return d.met ? 'Done' : d.checkin ? 'Posted · friends said no' : d.today ? 'Not yet' : 'Missed';
  return d.count == null ? (d.today ? 'Not yet' : 'Nothing logged') : `${fmt(d.count)} ${esc(r.unit)}`;
}
function calendarHTML(ch) {
  if (kindKey(ch) === 'bingo' || S.today < ch.startDate) return '';
  const r = R(ch), rows = calRows(ch), who = S.members.some(m => m.id === S.calWho) ? S.calWho : S.me.memberId;
  const ps = periods(ch), daily = r.cadence === 'daily';
  const lastKey = (ps.filter(p => p.start <= S.today).pop() || ps[0]).key;
  const sel = ps.some(p => p.key === S.calDate) ? S.calDate : lastKey;
  const people = [...S.members].sort((a, b) => (b.id === S.me.memberId) - (a.id === S.me.memberId));
  const chips = `<div class="whos">${people.map(m => `<button type="button" class="who ${m.id === who ? 'on' : ''}" data-who="${m.id}">${av(m, 30)}<span>${m.id === S.me.memberId ? 'You' : esc(m.name)}</span></button>`).join('')}</div>`;
  let grid;
  if (daily) {
    // Every week of the challenge sits side by side in a strip that scrolls like any list and settles on a week.
    // A "week" counts from the challenge's own first day (a Wednesday start runs Wed to Tue), so no strip starts with empty days.
    const monOf = d => addDays(ch.startDate, Math.floor(daysBetween(ch.startDate, d) / 7) * 7);
    const weeks = []; for (let m = ch.startDate; m <= ch.endDate; m = addDays(m, 7)) weeks.push(m);
    const weekHTML = mon => { const week = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
      return `<div class="calg" data-mon="${mon}" data-range="Week ${Math.floor(daysBetween(ch.startDate, mon) / 7) + 1}">${week.map(dt => `<b>${dt > ch.endDate ? '' : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][(new Date(dt + 'T12:00:00Z').getUTCDay() + 6) % 7]}</b>`).join('')}${week.map(dt => {
        if (dt < ch.startDate || dt > ch.endDate) return `<span class="dc out" aria-hidden="true"></span>`;
        const d = rows[who][dt], c = calCell(ch, d);
        const kk = kindKey(ch), logged = kk === 'count' ? (d?.today ? d.count > 0 : d?.met) : kk === 'checkin' ? (d?.today ? !!d.checkin : d?.met) : kk === 'best' ? !!d?.checkin : d?.count != null;
        const st = !d || d.future || d.before ? 'fut' : d.landing ? 'rest' : logged ? 'log' : (!d.today && kk !== 'pool') ? 'miss' : 'none';
        return `<button type="button" class="dc ${st} ${dt === S.today ? 'now' : ''} ${dt === sel ? 'sel' : ''}" data-cal="${dt}"><i>${Number(dt.slice(8))}</i><small>${st === 'rest' ? 'Rest' : st === 'miss' ? 'Missed' : st === 'log' ? c.v : ''}</small></button>`; }).join('')}</div>`; };
    if (!weeks.includes(S.calWeek)) S.calWeek = monOf(sel);
    grid = `<div class="calcard"><div class="calrange"></div><div class="calwk"><button type="button" class="carr" data-wk="-1" aria-label="Previous week">‹</button>
      <div class="calsc">${weeks.map(weekHTML).join('')}</div>
      <button type="button" class="carr" data-wk="1" aria-label="Next week">›</button></div>
</div>`;
  } else {
    grid = `<div class="calw">${ps.map((p, i) => { const c = calCell(ch, rows[who][p.key]); return `<button type="button" class="cw ${c.c} ${p.start <= S.today && S.today <= p.end ? 'now' : ''} ${p.key === sel ? 'sel' : ''}" data-cal="${p.key}"><small>${cap(periodWord(ch))} ${i + 1} · ${short(p.start)}</small><span>${c.v || '·'}</span></button>`; }).join('')}</div>`;
  }
  const p = ps.find(x => x.key === sel);
  const when = daily ? new Date(sel + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }) : `${cap(periodWord(ch))} of ${short(p.start)}`;
  const wm = S.members.find(m => m.id === who);
  const detail = `<div class="plain pad caldet" style="margin-top:10px">${av(wm, 44)}<div class="grow"><div class="muted" style="font-size:13px">${when}</div><div class="h3" style="margin-top:2px">${who === S.me.memberId ? 'You' : esc(wm.name)}: ${calText(ch, rows[who][sel])}</div></div></div>`;
  // For counts the tiles on top and the bar already say it all, so no extra line here.
  return `<div class="h3" style="margin-top:22px">Day by day</div><div style="margin-top:10px">${chips}</div>${grid}${kindKey(ch) === 'count' && daily ? '' : detail}`;
}
function bindCal() {
  $app.querySelectorAll('[data-who]').forEach(b => b.onclick = () => { S.calWho = b.dataset.who; const y = scrollY; render(); scrollTo(0, y); });
  $app.querySelectorAll('[data-cal]').forEach(b => b.onclick = () => { S.calDate = b.dataset.cal; const y = scrollY; render(); scrollTo(0, y); });
  const sc = $app.querySelector('.calsc'); if (!sc) return;
  const pages = [...sc.querySelectorAll('.calg')], at = () => sc.clientWidth ? Math.round(sc.scrollLeft / sc.clientWidth) : Math.max(0, pages.findIndex(p => p.dataset.mon === S.calWeek));
  const sync = () => { const i = Math.max(0, Math.min(pages.length - 1, at())); S.calWeek = pages[i].dataset.mon;
    $app.querySelector('.calrange').textContent = pages[i].dataset.range;
    const [bk, fw] = $app.querySelectorAll('[data-wk]'); bk.disabled = i === 0; fw.disabled = i === pages.length - 1; };
  const start = Math.max(0, pages.findIndex(p => p.dataset.mon === S.calWeek));
  sc.scrollLeft = start * sc.clientWidth; sync();
  let t; sc.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(sync, 80); }, { passive: true });
  $app.querySelectorAll('[data-wk]').forEach(b => b.onclick = () => sc.scrollTo({ left: (at() + Number(b.dataset.wk)) * sc.clientWidth, behavior: 'smooth' }));
}

function renderTable() {
  const ch = currentChapter(S.group.chapters, S.today);
  if (!ch) { $app.innerHTML = `<div class="wrap">${top()}</div>${tabs()}`; return bindTabs(); }
  const r = R(ch), k = kindKey(ch), started = S.today >= ch.startDate, over = S.today > ch.endDate;
  const asOf = over ? ch.endDate : S.today;
  const out = outcome(ch, S.members, asOf), rows = out.rows;
  const pot = potFor(S.group.chapters, S.members, ch);
  const led = ledger(S.group.chapters, S.members, S.today).reverse();
  const left = daysBetween(S.today, ch.endDate) + 1;
  const pw = periodWord(ch);
  const pv = potState(ch, S.members, started ? asOf : null);
  const title = k === 'pool' ? 'Group<br>total' : k === 'best' || k === 'bingo' ? "Who's<br>winning" : 'Who buys<br>dinner';
  let card;
  const tagWhen = over ? `Final · ${short(ch.endDate)}` : started ? `${plural(left, 'day')} left` : `Starts ${short(ch.startDate)}`;
  if (!started) card = `<div class="tag">${tagWhen}</div><div class="h2" style="margin-top:12px">Nobody yet.</div><div class="muted" style="font-size:13.5px;margin-top:10px">${esc(r.stake)}. This time it's ${dinners(pot)}.</div>`;
  else if (k === 'pool') card = `<div class="tag">Together · ${tagWhen}</div><div class="row" style="align-items:baseline;gap:8px;margin-top:16px"><span class="num" style="font-size:40px">${fmt(out.poolTotal)}</span><span class="muted">of ${fmt(r.goal)} ${esc(r.unit)}</span></div><div class="bar" style="margin-top:12px"><i style="width:${Math.min(100, out.poolTotal / r.goal * 100)}%"></i></div><div class="muted" style="font-size:13.5px;margin-top:12px">${out.poolDone ? 'Goal reached.' : `${esc(r.stake)} if the group falls short.`}</div>`;
  else if (out.owes && k !== 'best' && k !== 'bingo') card = `<div class="tag">Last place · ${tagWhen}</div><div class="row" style="margin-top:16px;gap:14px">${av(out.owes, 62)}<div><div class="h1" style="font-size:36px">${nameOf(out.owes)}</div><div class="muted" style="font-size:13.5px;margin-top:4px">${plural(out.owes.missed, `missed ${pw}`, `missed ${pw}s`)} · ${scoreText(ch, out.owes)}</div></div></div>
      <div class="muted" style="font-size:13.5px;margin-top:14px;line-height:1.45">${over ? `Buys ${dinners(pot)}.` : `If nobody misses a ${pw}, the ${dinners(pot)} carries over to next month.`}</div>`;
  else if (out.winner && (k === 'best' || k === 'bingo')) card = `<div class="tag">In front · ${tagWhen}</div><div class="row" style="margin-top:16px;gap:14px">${av(out.winner, 62)}<div><div class="h1" style="font-size:36px">${nameOf(out.winner)}</div><div class="muted" style="font-size:13.5px;margin-top:4px">${scoreText(ch, out.winner)}</div></div></div>
      <div class="muted" style="font-size:13.5px;margin-top:14px;line-height:1.45">${out.owes ? `${nameOf(out.owes)} ${out.owes.id === S.me.memberId ? 'are' : 'is'} last and ${over ? (out.owes.id === S.me.memberId ? 'buy' : 'buys') : 'would buy'} ${dinners(pot)}.` : 'Everyone is level at the bottom.'}</div>`;
  else if (over && out.allMade) card = `<div class="tag">${tagWhen}</div><div class="h2" style="margin-top:12px">Everyone made it.</div><div class="muted" style="font-size:13.5px;margin-top:10px;line-height:1.45">Nobody pays. ${out.groupDinner ? 'The group voted for dinner together.' : `Unless the group votes for dinner now, it rolls over to ${dinners(pot + 1)} next month.`}</div>`;
  else card = `<div class="tag">${tagWhen}</div><div class="h2" style="margin-top:12px">Everyone's on track.</div><div class="muted" style="font-size:13.5px;margin-top:10px;line-height:1.45">If it stays that way, nobody pays. At the end you all vote: dinner together, or roll it over to ${dinners(pot + 1)} next month.</div>`;
  const slip = r.slipFee ? `<div class="plain pad between" style="margin-top:12px"><div><div class="h3">Slip pot</div><div class="sub">${money(ch, r.slipFee)} for every missed ${pw}</div></div><div class="num" style="font-size:26px">${money(ch, out.pot)}</div></div>` : '';
  const sub = x => k === 'count' || k === 'checkin' || k === 'score' ? `${x.missed ? `<span class="warn">${plural(x.missed, 'missed', 'missed')}</span>` : `${x.streak}-${pw} streak`}${r.slipFee && x.missed ? ` · owes ${money(ch, x.missed * r.slipFee)}` : ''}` : k === 'best' ? `${plural(x.favs, 'pick')} from friends` : k === 'bingo' ? plural(x.lines, 'line') : `${Math.round(out.poolTotal ? x.total / out.poolTotal * 100 : 0)}% of the total`;
  $app.innerHTML = `<div class="wrap">${top(ch)}
    <div class="h1" style="margin-top:26px">${title}</div>
    <div class="glass" style="margin-top:20px"><div class="blobs"><i class="b1"></i><i class="b3"></i></div><div class="gin" style="padding:20px">${card}</div></div>
    ${(() => { const rc = lastAllMade(); return rc ? rollCard(rc) : ''; })()}
    ${slip}
    ${pv ? potCard(ch, pv, meM()) : ''}
    <div class="list" style="margin-top:12px">${rows.map((x, i) => `<div><span class="rank">${i + 1}</span>${av(S.members.find(m => m.id === x.id), 46, x.id === S.me.memberId ? 'ring' : '')}<div class="grow"><div class="nm">${nameOf(x)}</div><div class="sub">${sub(x)}</div></div><div class="num" style="font-size:22px">${bigNumber(ch, x)}</div></div>`).join('')}</div>
    <p class="dim" style="font-size:12px;margin-top:6px">${{ count: `Fewest missed ${pw}s first, then most ${esc(r.unit)}.`, checkin: `Fewest missed ${pw}s first. A post counts unless more friends say no than yes.`, best: `Most ${pw}s won first, then most picks.`, score: `Fewest missed first, then the ${r.better === 'low' ? 'lowest' : 'highest'} average.`, pool: 'Biggest share first.', bingo: 'Most lines first, then most squares.' }[k]}</p>
    ${led.length ? `<div class="sec"><div class="h2">Past months</div></div><div class="list">${led.map(l => `<div><div class="grow"><div class="nm">${esc(l.chapter.name)}</div><div class="sub">${short(l.chapter.startDate)} to ${short(l.chapter.endDate)}${l.winner ? ` · ${esc(l.winner)} won` : ''}</div></div><div style="text-align:right;font-size:13px">${l.owes ? `${esc(l.owes)} <span class="muted">bought ${dinners(l.pot)}</span>` : '<span class="ice">rolled over</span>'}${l.money ? `<div class="sub">${money(l.chapter, l.money)} pot</div>` : ''}</div></div>`).join('')}</div>` : ''}
  </div>${tabs()}`;
  bindTabs(); bindPot(ch);
}

// ---- group ----
function inviteUrl() { return `${location.origin}/g/${S.gid}`; }
async function shareInvite() {
  const url = inviteUrl(), text = `Join ${S.group.name} on Baton Club`;
  if (navigator.share) { try { await navigator.share({ title: 'Baton Club', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  await navigator.clipboard?.writeText(url).catch(() => {}); toast('Invite link copied');
}
function renderGroup() {
  const me = meM();
  const all = [...S.group.chapters].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const upcoming = all.find(c => c.startDate > S.today);
  const last = all[all.length - 1];
  const who = nextSetter(S.group.chapters, S.members, S.today);
  const editable = upcoming && (!upcoming.setBy || upcoming.setBy === me.id || R(all[all.indexOf(upcoming) - 1] || {}).nextPicker === 'anyone');
  const canAdd = !upcoming && !who.pending && (!who.id || who.id === me.id);
  const ns = last ? addDays(last.endDate, 1) : S.today, nsD = new Date(ns + 'T12:00:00Z');
  const ne = addDays(new Date(Date.UTC(nsD.getUTCFullYear(), nsD.getUTCMonth() + 1, 1, 12)).toISOString().slice(0, 10), -1);
  const v = upcoming || { kind: 'checkin', name: '', buffers: 0, startDate: ns < S.today ? S.today : ns, endDate: ne };
  let nextInfo = '';
  if (upcoming) nextInfo = `<div class="glass"><div class="blobs"><i class="b3"></i><i class="b2"></i></div><div class="gin"><div class="tag">Next up · starts ${short(upcoming.startDate)}</div><div class="h2" style="margin-top:10px">${esc(upcoming.name)}</div><div class="muted" style="font-size:13px;margin-top:6px">${KLABEL[kindKey(upcoming)]}${upcoming.setBy ? ` · set by ${nameOf(S.members.find(m => m.id === upcoming.setBy) || { name: 'a friend' })}` : ''}</div>${ruleChips(upcoming)}</div></div>`;
  else if (who.pending) nextInfo = `<div class="plain pad" style="font-size:14px;line-height:1.5">The winner of ${esc(last.name)} picks the next challenge once it ends on ${short(last.endDate)}.</div>`;
  else if (who.id && who.id !== me.id) nextInfo = `<div class="plain pad row" style="font-size:14px">${av(S.members.find(m => m.id === who.id), 40)}<div>${esc(who.name)} picks the next challenge${who.mode === 'random' ? ' (random pick)' : ''}.</div></div>`;
  else if (who.id === me.id) nextInfo = `<div class="plain pad" style="font-size:14px">${who.mode === 'random' ? 'The random pick landed on you.' : 'You won, so you pick.'} Set the next challenge below.</div>`;
  const showForm = canAdd || editable;
  const owner = groupOwner(S.group, S.members) === me.id;
  const startNext = last && last.endDate >= S.today ? addDays(last.endDate, 1) : S.today;
  $app.innerHTML = `<div class="wrap">${top()}
    ${groupNamer(S.group, S.members, S.today) === me.id ? `<div class="gname"><div class="h1 gtitle" id="gname" contenteditable="plaintext-only" spellcheck="false" enterkeyhint="done" aria-label="Group name, tap to change">${esc(S.group.name)}</div><span class="gpen" aria-hidden="true">✎</span></div>` : `<div class="h1" style="margin-top:26px">${esc(S.group.name)}</div>`}
    <div class="glass" style="margin-top:20px"><div class="blobs"><i class="b1"></i><i class="b4"></i></div><div class="gin row" style="gap:16px">
      <label style="position:relative;cursor:pointer">${av(me, 74)}<input type="file" accept="image/*" id="avfile" hidden><span style="position:absolute;right:-4px;bottom:-4px;width:28px;height:28px;border-radius:50%;background:var(--light);color:#05080c;display:flex;align-items:center;justify-content:center">${I.cam.replace(/22/g, '15')}</span></label>
      <div class="grow"><div class="h3 gtitle" id="myname" style="display:inline-block" contenteditable="plaintext-only" spellcheck="false" enterkeyhint="done" aria-label="Your name, tap to change">${esc(me.name)}</div>${me.avatar ? '' : '<div class="sub" style="margin-top:6px">Add a photo so friends see your face</div>'}</div></div></div>
    <button class="cta" id="inv" style="margin-top:14px">${I.share} Share the invite link</button>
    <div class="sec"><div class="h2">${plural(S.members.length, 'friend')}</div></div>
    <div class="list">${S.members.map(m => `<div>${av(m, 42)}<div class="grow"><div class="nm">${esc(m.name)}${m.id === me.id ? ' <span class="muted">(you)</span>' : ''}</div><div class="sub">Joined ${short(m.joinDate)}</div></div>${owner && m.id !== me.id ? `<button type="button" class="rpill" data-rm="${esc(m.id)}" style="padding:7px 13px;font-size:13px">Remove</button>` : ''}</div>`).join('')}</div>
    ${owner ? `<button class="lb full" id="lock" style="margin-top:10px">${S.group.closed ? 'Closed to new people · Open again' : 'Close group to new people'}</button>` : S.group.closed ? '<p class="dim" style="font-size:12.5px;margin:10px 2px 0">This group is closed to new people.</p>' : ''}
    <div class="sec" id="nextform"><div class="h2">Next<br>challenge</div></div>
    ${nextInfo}
    ${editable ? '<button class="lb full" id="chg" style="margin-top:12px">Change it</button>' : canAdd ? `<div id="nf" style="margin-top:${nextInfo ? 18 : 0}px">${tilesHTML()}</div>` : ''}
    <div class="sec"><div class="h2">Your groups</div></div>
    <div class="list" id="mygroups">${myGroups().map(g => `<div><button type="button" class="grow-row" data-go="${g}"><div class="gdot">${esc((groupNames()[g] || '?').slice(0, 1).toUpperCase())}</div><div class="grow"><div class="nm" data-gn="${g}">${esc(groupNames()[g] || 'Loading…')}</div></div><span class="${g === S.gid ? 'ice' : 'muted'}" style="font-size:13px">${g === S.gid ? 'Open now' : 'Open ›'}</span></button></div>`).join('')}</div>
    <div class="grid2" style="margin-top:10px"><button class="lb" id="newgroup">Start a new group</button><button class="lb" id="joinother">Join with a link</button></div>
    <div class="plain pad" style="margin-top:26px"><div class="h3">Using another phone?</div><div class="muted" style="font-size:13px;margin-top:6px;line-height:1.5">This is your personal link. Keep it to yourself: it signs in as you.</div>
      <button class="lb full" id="mylink" style="margin-top:12px">Copy my personal link</button>
      <button class="link" id="resetlink" style="display:block;margin:14px auto 0">Someone else has it? Get a new link</button></div>
    <p class="dim" style="font-size:12px;margin:18px 2px;line-height:1.5">In Safari, tap Share, then "Add to Home Screen" to use Baton Club like an app.</p>
  </div>${tabs()}`;
  $app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { if (b.dataset.go !== S.gid) location.href = '/g/' + b.dataset.go; });
  const gn = groupNames(); myGroups().filter(g => !gn[g]).forEach(g => api('groups/' + g).then(d => { saveName(g, d.group.name); const el = $app.querySelector(`[data-gn="${g}"]`); if (el) el.textContent = d.group.name; }).catch(() => $app.querySelector(`[data-go="${g}"]`)?.parentElement.remove()));
  $app.querySelector('#newgroup')?.addEventListener('click', () => { location.href = '/?new'; });
  $app.querySelector('#joinother')?.addEventListener('click', () => sheet(`<div class="h3">Join another group</div><div class="sub" style="margin-top:4px">Paste the invite link a friend sent you.</div><input class="in" id="jl" style="margin-top:14px" placeholder="baton-challenge.netlify.app/g/…"><button class="cta" id="ok" style="margin-top:12px">Open it</button>`,
    (el, close) => { const i = el.querySelector('#jl'); setTimeout(() => i.focus(), 50); el.querySelector('#ok').onclick = () => { const m = i.value.match(/\/g\/([\w-]+)/) || i.value.trim().match(/^([\w-]{6,20})$/); if (!m) return toast('That does not look like a Baton invite link'); location.href = '/g/' + m[1]; }; }, () => {}));
  // The setter taps the group name itself to change it. Enter or tapping away saves.
  const gt = $app.querySelector('#gname');
  if (gt) {
    gt.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); gt.blur(); } if (e.key === 'Escape') { gt.textContent = S.group.name; gt.blur(); } };
    gt.onblur = async () => {
      const name = gt.textContent.replace(/\s+/g, ' ').trim().slice(0, 40);
      if (!name || name === S.group.name) { gt.textContent = S.group.name; return; }
      if (await post('groupname', { name })) { S.group.name = name; saveName(S.gid, name); toast('Group renamed'); } else gt.textContent = S.group.name;
    };
  }
  bindTabs();
  document.getElementById('inv').onclick = shareInvite;
  // The person who made the group can remove someone and close the group to new people.
  $app.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => {
    const m = S.members.find(x => x.id === b.dataset.rm); if (!m) return;
    sheet(`<div class="h3">Remove ${esc(m.name)}?</div><div class="sub" style="margin-top:6px;line-height:1.5">Their logs, posts and photos go too. The group also closes to new people, so they can't come back with the invite link. You can open it again any time.</div><button class="cta" id="ok" style="margin-top:14px">Remove ${esc(m.name)}</button>`,
      (el, close) => { el.querySelector('#ok').onclick = async () => { close(); if (await post('remove', { targetId: m.id })) toast(`${m.name} removed. Group closed to new people.`); }; });
  });
  const lk = document.getElementById('lock');
  if (lk) lk.onclick = async () => { const closed = !S.group.closed; if (await post('lock', { closed })) toast(closed ? 'Closed. The invite link lets nobody new in.' : 'Open again. The invite link works.'); };
  document.getElementById('avfile').onchange = async e => {
    const f = e.target.files[0]; if (!f) return; toast('Uploading…');
    try { const photo = await shrink(f, 600); if (await post('avatar', { photo })) toast('Looking good'); } catch { toast('That photo did not work'); }
  };
  document.getElementById('mylink').onclick = async () => {
    const url = `${inviteUrl()}#me=${S.me.memberId}.${S.me.token}`;
    try { await navigator.clipboard.writeText(url); toast('Copied. Open it on your other phone.'); } catch { prompt('Your personal link', url); }
  };
  document.getElementById('resetlink').onclick = () => sheet(`<div class="h3">Get a new personal link?</div><div class="sub" style="margin-top:6px;line-height:1.5">The old link stops working, so anyone who had it is signed out. This phone stays signed in. Copy the new link to your other phones.</div><button class="cta" id="ok" style="margin-top:14px">Get a new link</button>`,
    (el, close) => { el.querySelector('#ok').onclick = async () => { close(); if (await post('resetlink', {})) toast('Done. The old link no longer works.'); }; });
  // Tap your name to change it, same as the group name. Enter or tapping away saves.
  const mn = document.getElementById('myname');
  mn.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); mn.blur(); } if (e.key === 'Escape') { mn.textContent = me.name; mn.blur(); } };
  mn.onblur = async () => { const n = mn.textContent.replace(/\s+/g, ' ').trim().slice(0, 24); if (!n || n === me.name) { mn.textContent = me.name; return; } if (!(await post('rename', { name: n }))) mn.textContent = me.name; };
  const send = upcoming => async draft => { const ok = await post('chapter', { chapter: draftToChapter(draft), editId: upcoming?.id }); if (ok) toast(upcoming ? 'Saved' : 'Sent. Everyone will see it.'); return ok; };
  const nf = document.getElementById('nf');
  if (nf) bindTiles(nf, id => openEditor({ draft: newDraft(id, { startDate: startNext }), title: tplTitle(id), sendLabel: 'Send to the group', onSend: send(null) }));
  const chg = document.getElementById('chg');
  if (chg) chg.onclick = () => openEditor({ draft: draftOf(upcoming), title: upcoming.name, sendLabel: 'Save changes', onSend: send(upcoming) });
}

addEventListener('popstate', route);
route();
