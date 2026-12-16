import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Circle } from 'react-native-svg';
import {
  addDays, currentChapter, daysBetween, favsFor, memberStats, nextSetter, outcome, peak, periodOf, periods,
  potFor, potState, R, restWord, votesFor,
} from '../lib/logic';
import { cap, dinners, fmt, nice, plural, short, timeAgo } from '../lib/format';
import { C, F, T } from '../lib/theme';
import { useGroup } from '../lib/group';
import { photoUrl } from '../lib/api';
import { pickPhoto } from '../lib/photo';
import {
  Avatar, Bar, Between, Body, Chips, Cta, Faces, Glass, GlassTile, H1, H2, H3, Icon, Input, Lb, LinkBtn, Muted, OLab, Pills,
  Plain, Row, RPill, Sec, Seg, Stepper, Tag, tap, useUI,
} from '../ui/kit';
import { KLABEL, kindKey, lastAllMade, money, periodWord, PotCard, RollCard, ruleChips, scoreText, useNameOf } from './shared';
import { Calendar } from './Calendar';

const whenWord = (ch: any, isCur: boolean) => ({ daily: isCur ? 'today' : 'yesterday', weekly: isCur ? 'this week' : 'last week', monthly: 'this month' } as any)[R(ch).cadence];
const periodLabel = (ch: any, p: any, ps: any[]) => ({ daily: `Day ${p.n}`, weekly: `Week ${p.n} of ${ps.length}`, monthly: `${short(ch.startDate)} to ${short(ch.endDate)}` } as any)[R(ch).cadence];

function selPeriod(ch: any, today: string, day: string) {
  const r = R(ch), ps = periods(ch), cur = periodOf(ch, today);
  if (!cur) return null;
  const i = ps.findIndex((p: any) => p.key === cur.key);
  let prev = null;
  if (r.cadence === 'daily') prev = periodOf(ch, addDays(today, -1));
  else if (r.cadence === 'weekly' && i > 0) prev = ps[i - 1];
  const sel = day === 'prev' && prev ? prev : cur;
  return { ps, cur, prev, sel, isCur: sel === cur };
}

export function Today({ onInvite, onSetNext }: { onInvite: () => void; onSetNext: () => void }) {
  const { group, today, meM, members, me } = useGroup();
  const [day, setDay] = useState('cur');
  const [calWho, setCalWho] = useState<string | null>(null);
  const [calDate, setCalDate] = useState<string | null>(null);
  const ch = currentChapter(group.chapters, today);
  if (!ch) return <Muted style={{ marginTop: 30 }}>No challenge yet.</Muted>;
  if (today < ch.startDate) return <Before ch={ch} onInvite={onInvite} />;
  if (today > ch.endDate) return <Over ch={ch} onSetNext={onSetNext} />;
  const k = kindKey(ch);
  const who = members.some(m => m.id === calWho) ? calWho! : me!.memberId;
  const cal = k === 'bingo' ? null : <Calendar ch={ch} who={who} setWho={setCalWho} sel={calDate} setSel={setCalDate} />;
  const P = selPeriod(ch, today, day)!;
  const sw = P.prev ? <Seg style={{ marginTop: 20 }} value={P.isCur ? 'cur' : 'prev'} onChange={setDay} items={R(ch).cadence === 'weekly' ? [['cur', 'This week'], ['prev', 'Last week']] : [['cur', 'Today'], ['prev', 'Yesterday']]} /> : null;
  const props = { ch, me: meM, P, sw, cal, calWho: who, calDate };
  if (k === 'count') return <CountView {...props} />;
  if (k === 'checkin' || k === 'best') return <CheckinView {...props} />;
  if (k === 'score') return <ScoreView {...props} />;
  if (k === 'pool') return <PoolView {...props} />;
  return <BingoView ch={ch} />;
}

type VP = { ch: any; me: any; P: any; sw: any; cal: any; calWho: string; calDate: string | null };

function Before({ ch, onInvite }: { ch: any; onInvite: () => void }) {
  const { gid, today, members } = useGroup();
  const left = daysBetween(today, ch.startDate), r = R(ch), p = peak(ch);
  const pv = potState(ch, members, null);
  return (
    <View>
      <H1 style={{ marginTop: 26 }}>Starts in{'\n'}{plural(left, 'day')}</H1>
      <Glass b={['b3', 'b4']} style={{ marginTop: 20 }}>
        <Tag>{nice(ch.startDate)} to {nice(ch.endDate)}</Tag>
        <H2 style={{ marginTop: 10 }}>{ch.name}</H2>
        <Muted style={{ fontSize: 13, marginTop: 6 }}>{KLABEL[kindKey(ch)]}{r.kind === 'count' ? ` · peaks at ${fmt(p.peak)} · ${fmt(p.total)} in all` : ''}</Muted>
        <Chips items={ruleChips(ch)} />
      </Glass>
      <Row style={{ marginTop: 22, gap: 12 }}><Faces members={members} gid={gid} /><Muted style={{ fontSize: 13 }}>{plural(members.length, 'friend')} in so far</Muted></Row>
      {pv ? <PotCard ch={ch} pv={pv} /> : null}
      <Cta style={{ marginTop: 20 }} icon={Icon.share()} label="Invite friends" onPress={onInvite} />
    </View>
  );
}

function Over({ ch, onSetNext }: { ch: any; onSetNext: () => void }) {
  const { gid, group, members, today, meM } = useGroup();
  const nameOf = useNameOf();
  const out = outcome(ch, members, ch.endDate), r = R(ch);
  const st = out.rows.find((x: any) => x.id === meM.id) || {};
  const pot = potFor(group.chapters, members, ch);
  const who = nextSetter(group.chapters, members, today);
  const upcoming = group.chapters.some((c: any) => c.startDate > today);
  let line;
  if (r.kind === 'pool') line = out.poolDone ? `Goal reached. ${fmt(out.poolTotal)} of ${fmt(r.goal)} ${r.unit}.` : `${fmt(out.poolTotal)} of ${fmt(r.goal)}. Not quite.`;
  else if (out.owes) line = `${out.owes.name} buys ${dinners(pot)}.`;
  else if (out.allMade) line = out.groupDinner ? 'Everyone made it. Dinner together.' : 'Everyone made it. Vote below: dinner now or roll over.';
  else line = out.winner ? `${out.winner.name} wins.` : 'It ended level.';
  const canSet = !upcoming && (!who.id || who.id === meM.id);
  const rc = lastAllMade(group, members, today);
  return (
    <View>
      <H1 style={{ marginTop: 26 }}>{ch.name} is done</H1>
      <Glass b={['b1', 'b3']} style={{ marginTop: 20 }}>
        <Tag>Finished {short(ch.endDate)}</Tag>
        <H2 style={{ marginTop: 12 }}>{line}</H2>
        {out.winner && r.kind !== 'count' ? <Row style={{ marginTop: 14 }}><Avatar m={out.winner} gid={gid} size={40} /><View><Text style={T.nm}>{nameOf(out.winner)}</Text><Text style={T.sub}>{scoreText(ch, out.winner)}</Text></View></Row> : null}
        {out.pot ? <Muted style={{ fontSize: 13, marginTop: 12 }}>Slip pot: {money(ch, out.pot)} from {plural(out.slips, 'slip')}.</Muted> : null}
      </Glass>
      {rc?.id === ch.id ? <RollCard c={ch} /> : null}
      <Row style={{ marginTop: 18, gap: 12, alignItems: 'stretch' }}>
        <GlassTile icon={Icon.arrow()} value={scoreText(ch, st, true)} label="You" v={0} />
        <GlassTile icon={String(st.best || 0)} value={plural(st.best || 0, periodWord(ch))} label="Best streak" v={1} />
      </Row>
      {upcoming ? null : canSet ? <Cta style={{ marginTop: 18 }} label="Set the next challenge" onPress={onSetNext} />
        : <Plain style={{ marginTop: 18 }}><Body style={{ fontSize: 14 }}>{who.pending ? 'The winner picks the next one.' : `${who.name} picks the next one.`}</Body></Plain>}
    </View>
  );
}

// Who's done: each friend's photo inside a ring that fills up to today's target, like activity rings.
function Rings({ pins }: { pins: any[] }) {
  const { gid } = useGroup();
  const R2 = 38, Cc = 2 * Math.PI * R2, rank = (p: any) => p.rest ? -1 : p.f;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 18, marginTop: 14 }}>
      {[...pins].sort((a, b) => rank(b) - rank(a)).map(p => (
        <View key={p.m.id} style={{ width: '33.33%', alignItems: 'center' }}>
          <View style={{ width: 84, height: 84, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={84} height={84} viewBox="0 0 84 84" style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
              <Circle cx={42} cy={42} r={R2} fill="none" stroke="#16252c" strokeWidth={6} strokeDasharray={p.rest ? '3 6' : undefined} />
              {p.rest ? null : <Circle cx={42} cy={42} r={R2} fill="none" stroke={p.f >= 1 ? '#acc6cd' : '#4a9ca6'} strokeWidth={6} strokeLinecap="round" strokeDasharray={`${(Cc * Math.max(p.f, 0.02)).toFixed(1)} ${Cc.toFixed(1)}`} />}
            </Svg>
            <Avatar m={p.m} gid={gid} size={62} plain />
            {p.f >= 1 ? <View style={{ position: 'absolute', right: 2, bottom: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: C.ice, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: C.bg }}><Text style={{ fontSize: 11, fontFamily: F.bold, color: C.bg }}>✓</Text></View> : null}
          </View>
          <Text numberOfLines={1} style={{ fontFamily: F.medium, fontSize: 13, color: C.text, marginTop: 7 }}>{p.me ? 'You' : p.m.name}</Text>
          <Text style={{ fontFamily: F.regular, fontSize: 12, color: C.muted }}>{p.s}</Text>
        </View>
      ))}
    </View>
  );
}

function CountView({ ch, me, P, sw, cal, calWho, calDate }: VP) {
  const { members, today, post, patchMe, sheet, toastFn } = useCtx();
  const r = R(ch);
  const stats = memberStats(ch, me, today, members);
  const row = stats.days.find((d: any) => d.key === P.sel.key) || {};
  const target = row.target || 0, count = row.count || 0, left = Math.max(0, target - count);
  const date = P.sel.key;
  const pins = members.map(m => {
    const x = memberStats(ch, m, today, members).days.find((d: any) => d.key === P.sel.key) || {};
    const f = x.landing ? 0 : x.met ? 1 : Math.min(1, x.target ? (x.count || 0) / x.target : 0);
    return { m, me: m.id === me.id, f, rest: !!x.landing, s: x.landing ? 'Rest day' : x.met ? 'Done' : `${fmt(x.count || 0)} of ${fmt(x.target)}` };
  });
  const setCount = (n: number) => {
    const m = JSON.parse(JSON.stringify(me)); m.logs ||= {}; m.logs[ch.id] ||= {}; m.logs[ch.id][date] = n; patchMe(m);
    post('log', { chapterId: ch.id, date, count: n });
  };
  const landing = async (on: boolean) => {
    if (on && !stats.landingsLeft) return toastFn(`No ${restWord(ch)}s left`);
    if (on && !(await confirmFn(`Use a ${restWord(ch)}?`, 'Your streak stays safe.', `Use a ${restWord(ch)}`))) return;
    post('landing', { chapterId: ch.id, period: date, on });
  };
  const { confirm: confirmFn } = useUI();
  // A tapped day (or friend) takes over the two tiles at the top: what was due that day, and what got done.
  let tiles = (
    <Row style={{ marginTop: 18, gap: 12, alignItems: 'stretch' }}>
      <GlassTile icon={String(row.n || '')} value={row.landing ? 'Rest' : fmt(target)} label={row.landing ? `day ${row.n}, streak safe` : cap(`${r.unit} ${whenWord(ch, P.isCur)}`)} v={0} />
      <GlassTile icon={Icon.arrow()} value={stats.streak} label="Day streak" v={1} />
    </Row>
  );
  const dt = calDate || today;
  if (!(dt === today && calWho === me.id)) {
    const m = members.find(x => x.id === calWho), d = m && memberStats(ch, m, today, members).days.find((x: any) => x.key === dt);
    if (d) {
      const day = short(dt);
      const done = d.future || d.before ? '–' : fmt(d.count || 0);
      const doneL = d.future ? 'Not yet' : d.before ? 'Not in the group yet' : d.landing ? 'Rest day' : d.met ? 'Done' : d.today ? `${fmt(Math.max(0, d.target - (d.count || 0)))} to go` : 'Missed';
      tiles = (
        <Row style={{ marginTop: 18, gap: 12, alignItems: 'stretch' }}>
          <GlassTile icon={String(d.n || '')} value={d.landing ? 'Rest' : fmt(d.target || 0)} label={d.landing ? `Rest day, ${day}` : `${cap(r.unit)} due ${day}`} v={0} />
          <GlassTile icon="✓" value={done} label={doneL} v={1} />
        </Row>
      );
    }
  }
  const other = () => sheet(close => <CountSheet title={`${cap(r.unit)} ${whenWord(ch, P.isCur)}`} target={target} count={count} onSave={n => { close(); if (n !== count) setCount(n); }} />);
  return (
    <View>
      {tiles}
      {cal}
      {sw}
      {row.landing ? (
        <Between style={{ marginTop: 18 }}><Muted style={{ fontSize: 14 }}>{cap(restWord(ch))} {whenWord(ch, P.isCur)}. Streak safe.</Muted><RPill label={`Undo ${restWord(ch)}`} onPress={() => landing(false)} /></Between>
      ) : (
        <>
          <Between style={{ marginTop: 20, alignItems: 'flex-end' }}>
            <Text style={{ fontFamily: F.logo, fontSize: 44, lineHeight: 46, color: C.text }}>{fmt(count)} <Text style={{ fontFamily: F.medium, fontSize: 17, color: C.muted }}>of {fmt(target)}</Text></Text>
            <Muted style={{ fontSize: 14, marginBottom: 4 }}>{left ? `${fmt(left)} to go` : 'Done'}</Muted>
          </Between>
          <Bar f={target ? count / target : 0} style={{ marginTop: 12 }} />
          <OLab>Add</OLab>
          <Pills items={[
            { label: '+10', onPress: () => setCount(count + 10) },
            { label: '+25', onPress: () => setCount(count + 25) },
            { label: left ? `All ${fmt(left)}` : 'All done', pri: true, disabled: !left, onPress: () => setCount(Math.max(count, target)) },
            { label: 'Other', onPress: other },
          ]} />
          {r.buffers ? <Between style={{ marginTop: 18 }}><Muted style={{ fontSize: 13 }}>Not today?</Muted><RPill disabled={!stats.landingsLeft} label={stats.landingsLeft ? `${cap(restWord(ch))} · ${stats.landingsLeft} left` : `No ${restWord(ch)}s left`} onPress={() => landing(true)} /></Between> : null}
        </>
      )}
      <Sec title={`Who's done\n${whenWord(ch, P.isCur)}`} right={short(P.sel.key)} />
      <Rings pins={pins} />
    </View>
  );
}
function CountSheet({ title, target, count, onSave }: { title: string; target: number; count: number; onSave: (n: number) => void }) {
  const [v, setV] = useState(count);
  return (
    <View>
      <H3>{title}</H3>
      <Muted style={{ marginTop: 4 }}>Set your total. Target is {fmt(target)}.</Muted>
      <View style={{ marginTop: 14 }}><Stepper value={v} by={5} onChange={setV} /></View>
      <Pills style={{ marginTop: 12 }} items={[-1, 1, 15, 50].map(b => ({ label: `${b > 0 ? '+' : '−'}${Math.abs(b)}`, onPress: () => setV(x => Math.max(0, (Number(x) || 0) + b)) }))} />
      <Cta label="Save" style={{ marginTop: 14 }} onPress={() => onSave(Math.round(Number(v)) || 0)} />
    </View>
  );
}

// ---- check-in and best-entry challenges ----
function PostForm({ ch, label, placeholder, onPost }: { ch: any; label: string; placeholder: string; onPost: (note: string, photo: string | null) => Promise<boolean> }) {
  const { toast } = useUI();
  const [photo, setPhoto] = useState<{ uri: string; dataUrl: string } | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const r = R(ch);
  const pick = async (camera = false) => { try { const p = await pickPhoto(1400, camera); if (p) setPhoto(p); } catch (e: any) { toast(e.message || 'That photo did not work. Try another?'); } };
  return (
    <View style={{ marginTop: 16 }}>
      <Pressable onPress={() => pick()} onLongPress={() => pick(true)} style={{ height: photo ? 240 : 150, borderRadius: 20, borderWidth: 1, borderStyle: photo ? 'solid' : 'dashed', borderColor: 'rgba(172,191,205,0.35)', backgroundColor: '#0a1115', alignItems: 'center', justifyContent: 'center', gap: 6, overflow: 'hidden' }}>
        {photo ? <Image source={{ uri: photo.uri }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <>{Icon.cam()}<Text style={{ fontFamily: F.semi, fontSize: 14, color: C.ice }}>{r.proof === 'photo' ? 'Add a photo' : 'Add a photo (optional)'}</Text></>}
      </Pressable>
      <Input value={note} onChangeText={setNote} maxLength={280} placeholder={placeholder} multiline style={{ marginTop: 10, minHeight: 70, textAlignVertical: 'top' }} />
      <Cta label={label} busy={busy} style={{ marginTop: 10 }} onPress={async () => {
        if (r.proof === 'photo' && !photo) return toast('This one needs a photo');
        setBusy(true); const ok = await onPost(note, photo?.dataUrl || null); setBusy(false);
        if (ok) { setNote(''); setPhoto(null); }
      }} />
    </View>
  );
}

function EntryTile({ m, ci, corner, onPress }: { m: any; ci: any; corner?: string; onPress?: () => void }) {
  const { gid } = useGroup();
  const nameOf = useNameOf();
  return (
    <Pressable onPress={onPress} style={{ width: '48.5%', height: 178, borderRadius: 20, overflow: 'hidden', backgroundColor: ci.photo ? '#0c151a' : '#123342' }}>
      {ci.photo ? <Image source={{ uri: photoUrl(gid, ci.photo) }} style={StyleSheet.absoluteFill} contentFit="cover" />
        : <Text numberOfLines={4} style={{ position: 'absolute', left: 14, right: 14, top: 14, fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: C.text }}>{ci.note || 'Done'}</Text>}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '55%', backgroundColor: 'rgba(0,0,0,0.35)' }} />
      {corner ? <View style={{ position: 'absolute', right: 10, top: 10, paddingVertical: 4, paddingHorizontal: 8, borderRadius: 9, backgroundColor: 'rgba(5,8,12,0.6)' }}><Text style={{ fontFamily: F.semi, fontSize: 11, color: C.text }}>{corner}</Text></View> : null}
      <Row style={{ position: 'absolute', left: 10, right: 10, bottom: 10, gap: 7 }}><Avatar m={m} gid={gid} size={24} /><Text numberOfLines={1} style={{ fontFamily: F.semi, fontSize: 12.5, color: C.text, flex: 1 }}>{nameOf(m)}</Text></Row>
    </Pressable>
  );
}

function CheckinView({ ch, me, P, sw, cal }: VP) {
  const { gid, members, today, post, sheet, toastFn } = useCtx();
  const { confirm } = useUI();
  const r = R(ch), best = r.scoring === 'best';
  const stats = memberStats(ch, me, today, members);
  const row = stats.days.find((d: any) => d.key === P.sel.key) || {};
  const mine = row.checkin, key = P.sel.key, when = whenWord(ch, P.isCur);
  const myFav = me.votes?.[ch.id]?.['fav|' + key];
  const status = row.landing ? 'Resting' : mine ? (best ? 'Posted' : row.votes?.counts ? 'Done' : 'Disputed') : 'Not yet';
  const landing = async (on: boolean) => {
    if (on && !stats.landingsLeft) return toastFn(`No ${restWord(ch)}s left`);
    if (on && !(await confirm(`Use a ${restWord(ch)}?`, 'Your streak stays safe.', `Use a ${restWord(ch)}`))) return;
    post('landing', { chapterId: ch.id, period: key, on });
  };
  let mineEl;
  if (row.landing) mineEl = <Plain style={{ marginTop: 16 }}><H3>Resting</H3><Muted style={{ marginTop: 6 }}>You used a {restWord(ch)}. Your streak is safe.</Muted><LinkBtn style={{ marginTop: 10 }} label="Undo" onPress={() => landing(false)} /></Plain>;
  else if (mine) {
    const v = votesFor(ch, me.id, key, members), favs = favsFor(ch, me.id, key, members);
    mineEl = (
      <Glass b={[]} style={{ marginTop: 16 }} inner={{ padding: 0 }}>
        {mine.photo ? <Image source={{ uri: photoUrl(gid, mine.photo) }} style={{ width: '100%', height: 300 }} contentFit="cover" /> : null}
        <View style={{ padding: 16, paddingHorizontal: 18 }}>
          {mine.note ? <Body style={{ lineHeight: 21 }}>{mine.note}</Body> : null}
          <Between style={{ marginTop: mine.note ? 10 : 0 }}>
            <Text style={{ fontFamily: F.regular, fontSize: 12.5, color: !best && v.no > v.yes ? C.warn : C.muted, flex: 1 }}>{best ? (favs ? `${plural(favs, 'friend')} picked yours` : 'Friends pick their favourite') : v.no > v.yes ? `${plural(v.no, 'friend')} say it doesn't count` : v.yes ? `${plural(v.yes, 'friend')} say it counts` : 'Friends can say if it counts'}</Text>
            <Row style={{ gap: 14 }}>
              <LinkBtn label="Edit" onPress={() => sheet(close => <NoteSheet note={mine.note || ''} onSave={n => { close(); post('checkin', { chapterId: ch.id, period: key, note: n }); }} />)} />
              <LinkBtn label="Remove" color={C.muted} onPress={async () => { if (await confirm('Remove your post?', 'Your photo and note go too.', 'Remove it')) post('checkin', { chapterId: ch.id, period: key, remove: true }); }} />
            </Row>
          </Between>
        </View>
      </Glass>
    );
  } else mineEl = (
    <View>
      <PostForm ch={ch} label={best ? 'Post my entry' : r.cadence === 'daily' ? 'I did it' : 'Check in'} placeholder={best ? 'Tell them about it' : 'How did it go? (optional)'}
        onPost={(note, photo) => post('checkin', { chapterId: ch.id, period: key, note, photo })} />
      {r.buffers ? <LinkBtn style={{ marginTop: 12 }} label={stats.landingsLeft ? `Use a ${restWord(ch)} (${stats.landingsLeft} left)` : `No ${restWord(ch)}s left`} onPress={() => landing(true)} /> : null}
    </View>
  );
  const others = members.filter(m => m.id !== me.id).map(m => ({ m, x: memberStats(ch, m, today, members).days.find((d: any) => d.key === key) || {} }));
  return (
    <View>
      <Row style={{ marginTop: 18, gap: 12, alignItems: 'stretch' }}>
        <GlassTile icon={String(P.sel.n)} value={status} label={`${periodLabel(ch, P.sel, P.ps)} · ${when}`} v={0} />
        {best ? <GlassTile icon="★" value={stats.wins} label={cap(plural(stats.wins, 'win').replace(/^\d+ /, '') + ' so far')} v={1} />
          : <GlassTile icon={Icon.arrow()} value={stats.streak} label={`${periodWord(ch)} streak`} v={1} />}
      </Row>
      {cal}
      {sw}
      {mineEl}
      <Sec title={best ? 'Entries' : `Friends\n${when}`} right={best ? (myFav ? 'You picked one' : 'Tap to pick') : undefined} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
        {others.length ? others.map(({ m, x }) => x.checkin
          ? <EntryTile key={m.id} m={m} ci={x.checkin} corner={best ? (myFav === m.id ? 'Your pick' : x.favs ? `★ ${x.favs}` : '') : (x.votes?.counts ? '' : 'Disputed')} onPress={() => sheet(close => <EntrySheet ch={ch} pkey={key} targetId={m.id} close={close} />)} />
          : (
            <View key={m.id} style={{ width: '48.5%', height: 178, borderRadius: 20, backgroundColor: '#0a1115', borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(172,191,205,0.28)', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Avatar m={m} gid={gid} size={40} faded />
              <Text style={{ fontFamily: F.regular, fontSize: 13, color: C.dim }}>{m.name} · {x.landing ? 'resting' : 'not yet'}</Text>
            </View>
          )) : <Muted>Invite friends from the Group tab.</Muted>}
      </View>
    </View>
  );
}
function NoteSheet({ note, onSave }: { note: string; onSave: (n: string) => void }) {
  const [v, setV] = useState(note);
  return <View><H3>Your note</H3><Input value={v} onChangeText={setV} multiline maxLength={280} style={{ marginTop: 14, minHeight: 90, textAlignVertical: 'top' }} autoFocus /><Cta label="Save" style={{ marginTop: 12 }} onPress={() => onSave(v)} /></View>;
}
function EntrySheet({ ch, pkey, targetId, close }: { ch: any; pkey: string; targetId: string; close: () => void }) {
  const { gid, members, meM, me, patchMe } = useGroup();
  const { toast } = useUI();
  const r = R(ch), best = r.scoring === 'best', m = members.find(x => x.id === targetId);
  const ci = m?.checkins?.[ch.id]?.[pkey];
  if (!m || !ci) return null;
  const v = votesFor(ch, m.id, pkey, members), my = meM.votes?.[ch.id]?.[m.id + '|' + pkey], fav = meM.votes?.[ch.id]?.['fav|' + pkey];
  const vote = async (body: object) => {
    try { const { api } = await import('../lib/api'); const d = await api(`groups/${gid}/vote`, { ...me, chapterId: ch.id, period: pkey, targetId: m.id, ...body }); patchMe(d.member); }
    catch (e: any) { toast(e.message); }
  };
  return (
    <View>
      <Row><Avatar m={m} gid={gid} size={40} /><View style={{ flex: 1 }}><Text style={T.nm}>{m.name}</Text><Text style={T.sub}>{timeAgo(ci.at)}</Text></View></Row>
      {ci.photo ? <Image source={{ uri: photoUrl(gid, ci.photo) }} style={{ width: '100%', height: 380, borderRadius: 22, marginTop: 14 }} contentFit="cover" /> : null}
      {ci.note ? <Body style={{ fontSize: 15.5, lineHeight: 22, marginTop: 12 }}>{ci.note}</Body> : null}
      {best ? (
        <>
          {fav === m.id ? <Lb style={{ marginTop: 16 }} label="Your pick · tap to undo" onPress={async () => { await vote({ fav: null }); close(); }} />
            : <Cta style={{ marginTop: 16 }} label={`Pick as the best ${whenWord(ch, true).replace('this ', '')}`} onPress={async () => { await vote({ fav: m.id }); close(); }} />}
          <Muted style={{ fontSize: 12.5, marginTop: 10, textAlign: 'center' }}>{plural(favsFor(ch, m.id, pkey, members), 'friend')} picked this</Muted>
        </>
      ) : (
        <Row style={{ marginTop: 16 }}>
          <Lb style={{ flex: 1 }} on={my === 'yes'} label={`Counts${v.yes ? ` · ${v.yes}` : ''}`} onPress={() => vote({ vote: my === 'yes' ? null : 'yes' })} />
          <Lb style={{ flex: 1 }} on={my === 'no'} label={`Doesn't count${v.no ? ` · ${v.no}` : ''}`} onPress={() => vote({ vote: my === 'no' ? null : 'no' })} />
        </Row>
      )}
    </View>
  );
}

// ---- score ----
function ScoreView({ ch, me, P, sw, cal }: VP) {
  const { gid, members, today, post, toastFn } = useCtx();
  const { confirm } = useUI();
  const r = R(ch), key = P.sel.key, when = whenWord(ch, P.isCur);
  const stats = memberStats(ch, me, today, members);
  const row = stats.days.find((d: any) => d.key === key) || {};
  const [v, setV] = useState(row.count != null ? String(row.count) : '');
  const list = members.map(m => ({ m, s: memberStats(ch, m, today, members) })).map(({ m, s }) => ({ m, s, x: s.days.find((d: any) => d.key === key) || {} }))
    .sort((a, b) => Number(a.x.count == null) - Number(b.x.count == null) || (r.better === 'low' ? a.x.count - b.x.count : b.x.count - a.x.count));
  const landing = async (on: boolean) => {
    if (on && !stats.landingsLeft) return toastFn(`No ${restWord(ch)}s left`);
    if (on && !(await confirm(`Use a ${restWord(ch)}?`, 'Your streak stays safe.', `Use a ${restWord(ch)}`))) return;
    post('landing', { chapterId: ch.id, period: key, on });
  };
  return (
    <View>
      <Row style={{ marginTop: 18, gap: 12, alignItems: 'stretch' }}>
        <GlassTile icon={String(P.sel.n)} value={row.landing ? 'Rest' : fmt(row.count)} label={`Your ${r.unit} ${when}`} v={0} />
        <GlassTile icon={r.better === 'low' ? '↓' : '↑'} value={fmt(stats.avg == null ? null : Math.round(stats.avg * 10) / 10)} label={`Your average · ${r.better === 'low' ? 'lowest' : 'highest'} wins`} v={1} />
      </Row>
      {cal}
      {sw}
      {row.landing ? <Plain style={{ marginTop: 16 }}><H3>Resting</H3><LinkBtn style={{ marginTop: 8 }} label="Undo" onPress={() => landing(false)} /></Plain> : (
        <>
          <Row style={{ marginTop: 18 }}>
            <Input style={{ flex: 1, width: undefined }} value={v} onChangeText={setV} keyboardType="decimal-pad" placeholder={`Your ${r.unit}`} />
            <Cta style={{ width: 130 }} label={row.count == null ? 'Save' : 'Update'} onPress={() => { const n = Number(v.replace(',', '.')); if (v === '' || !Number.isFinite(n)) return toastFn('Type a number'); post('log', { chapterId: ch.id, period: key, count: n }); }} />
          </Row>
          <Between style={{ marginTop: 12 }}>
            {row.count != null ? <LinkBtn label="Clear" onPress={() => { setV(''); post('log', { chapterId: ch.id, period: key, clear: true }); }} /> : <View />}
            {r.buffers ? <LinkBtn label={stats.landingsLeft ? `${cap(restWord(ch))} (${stats.landingsLeft} left)` : `No ${restWord(ch)}s left`} onPress={() => landing(true)} /> : null}
          </Between>
        </>
      )}
      <Sec title={cap(when)} right={r.better === 'low' ? 'Lowest first' : 'Highest first'} />
      {list.map(({ m, s, x }, i) => (
        <ListRow key={m.id} last={i === list.length - 1}>
          <Avatar m={m} gid={gid} size={42} ring={m.id === me.id} />
          <View style={{ flex: 1 }}><Text style={T.nm}>{m.id === me.id ? 'You' : m.name}</Text><Text style={T.sub}>{x.landing ? 'Resting' : x.count == null ? 'Not yet' : cap(r.unit)}{s.avg == null ? '' : ` · average ${fmt(Math.round(s.avg * 10) / 10)}`}</Text></View>
          <Text style={[T.num, { fontSize: 22, color: x.count == null ? C.dim : C.text }]}>{x.count == null ? '–' : fmt(x.count)}</Text>
        </ListRow>
      ))}
    </View>
  );
}

// ---- group pool ----
function PoolView({ ch, me, P, sw, cal }: VP) {
  const { gid, members, today, post, toastFn } = useCtx();
  const { confirm } = useUI();
  const r = R(ch), key = P.sel.key, when = whenWord(ch, P.isCur);
  const out = outcome(ch, members, today);
  const stats = out.rows.find((x: any) => x.id === me.id) || {};
  const row = stats.days?.find((d: any) => d.key === key) || {};
  const [v, setV] = useState('');
  const daysLeft = daysBetween(today, ch.endDate) + 1;
  return (
    <View>
      <Glass b={['b1', 'b2', 'b4']} style={{ marginTop: 18 }}>
        <Tag>Together · {plural(daysLeft, 'day')} left</Tag>
        <Row style={{ alignItems: 'baseline', gap: 8, marginTop: 22 }}><Text style={[T.num, { fontSize: 44 }]}>{fmt(out.poolTotal)}</Text><Muted>of {fmt(r.goal)} {r.unit}</Muted></Row>
        <Bar f={r.goal ? out.poolTotal / r.goal : 0} style={{ marginTop: 12 }} />
        <Muted style={{ fontSize: 13, marginTop: 10 }}>{out.poolDone ? 'Goal reached. Keep going.' : `${fmt(Math.max(0, r.goal - out.poolTotal))} to go`}</Muted>
      </Glass>
      {sw}
      <Row style={{ marginTop: 18 }}>
        <Input style={{ flex: 1, width: undefined }} value={v} onChangeText={setV} keyboardType="decimal-pad" placeholder={`Add ${r.unit}`} />
        <Cta style={{ width: 130 }} label="Add" onPress={async () => { const n = Number(v.replace(',', '.')); if (!n || !Number.isFinite(n)) return toastFn('Type an amount'); if (await post('log', { chapterId: ch.id, period: key, count: (row.count || 0) + n })) setV(''); }} />
      </Row>
      <Between style={{ marginTop: 12 }}>
        <Muted style={{ fontSize: 13 }}>You added {fmt(row.count || 0)} {when}</Muted>
        {row.count ? <LinkBtn label="Clear" onPress={async () => { if (await confirm(`Clear your ${fmt(row.count)} ${r.unit} ${when}?`, 'You can add it again any time.', 'Clear it')) post('log', { chapterId: ch.id, period: key, clear: true }); }} /> : null}
      </Between>
      <Sec title={'Who added\nwhat'} />
      {out.rows.map((x: any, i: number) => (
        <ListRow key={x.id} last={i === out.rows.length - 1}>
          <Avatar m={members.find(m => m.id === x.id)} gid={gid} size={42} ring={x.id === me.id} />
          <View style={{ flex: 1 }}><Text style={T.nm}>{x.id === me.id ? 'You' : x.name}</Text><Bar f={out.poolTotal ? x.total / out.poolTotal : 0} style={{ marginTop: 7 }} /></View>
          <Text style={[T.num, { fontSize: 20, minWidth: 60, textAlign: 'right' }]}>{fmt(x.total)}</Text>
        </ListRow>
      ))}
      {cal}
    </View>
  );
}

// ---- bingo ----
function Board({ s, small, onSq }: { s: any; small?: boolean; onSq?: (i: number) => void }) {
  const { gid } = useGroup();
  const side = Math.round(Math.sqrt(s.squares.length)) || 1;
  if (small) return (
    <View style={{ width: 54, flexDirection: 'row', flexWrap: 'wrap', gap: 3 }}>
      {s.squares.map((q: any) => <View key={q.i} style={{ width: (54 - 3 * (side - 1)) / side, aspectRatio: 1, borderRadius: 3, backgroundColor: q.done ? C.steel : 'rgba(255,255,255,0.08)' }} />)}
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {s.squares.map((q: any) => (
        <Pressable key={q.i} onPress={() => { tap(); onSq?.(q.i); }} style={{ width: `${(100 - 2.4 * (side - 1)) / side}%`, aspectRatio: 1, borderRadius: 16, overflow: 'hidden', padding: 10, justifyContent: 'flex-end', backgroundColor: q.done && !q.checkin?.photo ? '#1a4b58' : '#0b1418', borderWidth: 1, borderColor: q.done ? 'rgba(172,191,205,0.55)' : C.line }}>
          {q.checkin?.photo ? <><Image source={{ uri: photoUrl(gid, q.checkin.photo) }} style={StyleSheet.absoluteFill} contentFit="cover" /><View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.4)' }]} /></> : null}
          {q.done ? <View style={{ position: 'absolute', top: 8, right: 8, width: 20, height: 20, borderRadius: 10, backgroundColor: C.light, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 12, fontFamily: F.bold, color: C.bg }}>✓</Text></View> : null}
          <Text style={{ fontFamily: F.medium, fontSize: 12.5, lineHeight: 15.5, color: C.text }}>{q.text}</Text>
        </Pressable>
      ))}
    </View>
  );
}
function BingoView({ ch }: { ch: any }) {
  const { gid, members, today, meM, post, sheet } = useCtx();
  const out = outcome(ch, members, today);
  const s = out.rows.find((x: any) => x.id === meM.id);
  const open = (i: number) => {
    const key = 'b' + i, text = R(ch).squares[i], ci = meM.checkins?.[ch.id]?.[key];
    if (ci) {
      const v = votesFor(ch, meM.id, key, members);
      sheet(close => (
        <View>
          <Tag>Square {i + 1}</Tag><H2 style={{ marginTop: 8 }}>{text}</H2>
          {ci.photo ? <Image source={{ uri: photoUrl(gid, ci.photo) }} style={{ width: '100%', height: 320, borderRadius: 22, marginTop: 14 }} contentFit="cover" /> : null}
          {ci.note ? <Body style={{ marginTop: 12 }}>{ci.note}</Body> : null}
          <Text style={{ fontFamily: F.regular, fontSize: 12.5, marginTop: 12, color: v.no > v.yes ? C.warn : C.muted }}>{v.no > v.yes ? `${plural(v.no, 'friend')} say it doesn't count` : 'Ticked off'}</Text>
          <Lb style={{ marginTop: 16 }} label="Untick this square" onPress={async () => { await post('checkin', { chapterId: ch.id, period: key, remove: true }); close(); }} />
        </View>
      ));
      return;
    }
    sheet(close => (
      <View>
        <Tag>Square {i + 1}</Tag><H2 style={{ marginTop: 8 }}>{text}</H2>
        <PostForm ch={ch} label="Tick it off" placeholder="Where, when, who with? (optional)" onPost={async (note, photo) => { const ok = await post('checkin', { chapterId: ch.id, period: key, note, photo }); if (ok) close(); return ok; }} />
      </View>
    ));
  };
  return (
    <View>
      <Row style={{ marginTop: 18, gap: 12, alignItems: 'stretch' }}>
        <GlassTile icon={String(R(ch).squares.length)} value={`${s.total} of ${s.squares.length}`} label="Squares done" v={0} />
        <GlassTile icon={Icon.arrow()} value={s.lines} label={cap(plural(s.lines, 'line').replace(/^\d+ /, ''))} v={1} />
      </Row>
      <Sec title="Your board" right={`Until ${short(ch.endDate)}`} />
      <Board s={s} onSq={open} />
      <Sec title="Everyone" />
      {out.rows.map((x: any, i: number) => (
        <ListRow key={x.id} last={i === out.rows.length - 1}>
          <Avatar m={members.find(m => m.id === x.id)} gid={gid} size={42} ring={x.id === meM.id} />
          <View style={{ flex: 1 }}><Text style={T.nm}>{x.id === meM.id ? 'You' : x.name}</Text><Text style={T.sub}>{plural(x.total, 'square')} · {plural(x.lines, 'line')}</Text></View>
          <Board s={x} small />
        </ListRow>
      ))}
    </View>
  );
}

export const ListRow = ({ children, last }: { children: any; last?: boolean }) =>
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 13, borderBottomWidth: last ? 0 : 1, borderBottomColor: C.line }}>{children}</View>;

function useCtx() {
  const g = useGroup(); const ui = useUI();
  return { ...g, sheet: ui.sheet, toastFn: ui.toast };
}
