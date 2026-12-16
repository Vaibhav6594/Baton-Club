import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import { addDays, daysBetween, R } from '../lib/logic';
import { cap, fmt, short } from '../lib/format';
import { C, F } from '../lib/theme';
import { Bar, BigInput, Blobs, Cta, Glass, H3, Input, LinkBtn, Muted, OChip, OLab, Stepper, tap, useUI } from '../ui/kit';
import { kindKey } from './shared';

// ---- templates: pick one, then tweak it ----
export const TEMPLATES = [
  { id: 'ladder', days: 30, t: 'Daily count', s: 'A bit more each day', ch: { kind: 'count', name: 'Push-ups', unit: 'push-ups', start: 10, step: 10, buffers: 4 } },
  { id: 'dish', days: 28, t: 'Dish of the week', s: 'Best plate wins', ch: { kind: 'checkin', scoring: 'best', cadence: 'weekly', name: 'Dish of the week', proof: 'photo' } },
  { id: 'daily', days: 30, t: 'Daily habit', s: 'Did it or not', ch: { kind: 'checkin', cadence: 'daily', name: 'Read 20 pages', buffers: 3 } },
  { id: 'race', days: 28, t: 'Saturday 5k', s: 'Fastest time wins', ch: { kind: 'score', cadence: 'weekly', better: 'low', name: 'Saturday 5k', unit: 'minutes', buffers: 1 } },
  { id: 'pool', days: 30, t: 'Together', s: 'One shared goal', ch: { kind: 'pool', cadence: 'daily', name: 'Kilometres together', unit: 'km', goal: 500 } },
  { id: 'bingo', days: 30, t: 'Bingo', s: '9 things to do', ch: { kind: 'bingo', name: 'Winter bingo', squares: ['Swim in cold water', 'Cook for six', 'Watch a sunrise', 'Call grandma', 'Finish a book', 'Climb something', 'Phone-free day', 'Try a new sport', 'Write a letter'] } },
  { id: 'own', days: 30, t: 'Start from scratch', s: 'Any idea. Set every rule yourself.', ch: { kind: 'checkin', name: '' } },
];
const BASE = { scoring: 'complete', cadence: 'daily', proof: 'optional', better: 'high', buffers: 0, goal: 0, start: 10, step: 10, unit: '', squares: [] as string[], stake: 'Last place buys dinner', slipFee: 0, potAmount: 0, potEndings: ['winner', 'split', 'dinner'], nextPicker: 'anyone', currency: '€' };
const clone = (o: any) => JSON.parse(JSON.stringify(o));
export function newDraft(id: string, keep: any = {}) { const t = TEMPLATES.find(x => x.id === id)!; return { ...BASE, days: t.days, ...clone(t.ch), ...keep, tpl: id }; }
export function draftOf(ch: any) { return { ...BASE, ...clone(ch), days: daysBetween(ch.startDate, ch.endDate) + 1, tpl: 'own' }; }
export const tplTitle = (id: string) => id === 'own' ? 'Your own challenge' : TEMPLATES.find(t => t.id === id)!.t;
export const draftToChapter = (d: any) => {
  const { tpl, id, setBy, days, ...rest } = d;
  return { ...rest, endDate: addDays(d.startDate, (Number(days) || 30) - 1), squares: (d.squares || []).filter(Boolean), unit: d.unit || (d.kind === 'score' ? 'points' : String(d.name || '').toLowerCase()) };
};

const Mini = ({ children, style }: any) => <View style={[{ position: 'absolute', left: 14, top: 14 }, style]}>{children}</View>;
function TplArt({ id }: { id: string }) {
  const sq = (on: boolean, n: number, r = 4, star = false) => <View style={{ width: n, height: n, borderRadius: r, backgroundColor: on ? C.ice : 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' }}>{star && on ? <Text style={{ fontSize: 13, color: C.bg }}>★</Text> : null}</View>;
  if (id === 'dish') return <><Blobs b={['b3', 'b2']} /><Mini style={{ flexDirection: 'row', flexWrap: 'wrap', width: 65, gap: 5 }}>{[0, 1, 0, 0].map((x, i) => <React.Fragment key={i}>{sq(!!x, 30, 8, true)}</React.Fragment>)}</Mini></>;
  if (id === 'own') return <><Blobs b={['b2', 'b4']} /><View style={{ position: 'absolute', left: 16, top: 20, width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 22, color: C.ice, marginTop: -2 }}>+</Text></View></>;
  if (id === 'ladder') return <><Blobs b={['b1', 'b3']} /><Mini style={{ width: 68, height: 68, alignItems: 'center', justifyContent: 'center' }}>
    <Svg width={68} height={68} viewBox="0 0 60 60" style={{ position: 'absolute' }}><Circle cx={30} cy={30} r={25} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth={6} /><Circle cx={30} cy={30} r={25} fill="none" stroke="rgba(172,198,205,.9)" strokeWidth={6} strokeLinecap="round" strokeDasharray="110 157" transform="rotate(-90 30 30)" /></Svg>
    <Text style={{ fontFamily: F.head, fontSize: 15, color: C.text }}>+10</Text></Mini></>;
  if (id === 'daily') return <><Blobs b={['b3', 'b4']} /><Mini style={{ left: 14, top: 18, flexDirection: 'row', flexWrap: 'wrap', width: 7 * 18, gap: 4 }}>{[1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 0, 0].map((x, i) => <React.Fragment key={i}>{sq(!!x, 14)}</React.Fragment>)}</Mini></>;
  if (id === 'race') return <><Blobs b={['b2', 'b3']} /><Mini style={{ top: 18 }}><Text style={{ fontFamily: F.head, fontSize: 30, color: C.text }}>24:10</Text></Mini></>;
  if (id === 'pool') return <><Blobs b={['b1', 'b4']} /><Mini style={{ top: 18, right: 14 }}><Text style={{ fontFamily: F.head, fontSize: 26, color: C.text }}>212<Text style={{ fontSize: 14, color: C.muted }}> / 500 km</Text></Text><Bar f={0.42} style={{ marginTop: 10 }} /></Mini></>;
  return <><Blobs b={['b1', 'b2']} /><Mini style={{ flexDirection: 'row', flexWrap: 'wrap', width: 68, gap: 4 }}>{[1, 0, 1, 0, 1, 0, 0, 1, 0].map((x, i) => <React.Fragment key={i}>{sq(!!x, 20, 5)}</React.Fragment>)}</Mini></>;
}
export function Tiles({ onPick }: { onPick: (id: string) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
      {TEMPLATES.map(t => {
        const own = t.id === 'own';
        return (
          <Pressable key={t.id} onPress={() => { tap(); onPick(t.id); }} style={({ pressed }) => [{ width: own ? '100%' : '48.5%', height: own ? 76 : 140, borderRadius: 20, overflow: 'hidden', backgroundColor: C.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' }, pressed && { opacity: 0.85 }]}>
            <TplArt id={t.id} />
            <View style={own ? { position: 'absolute', left: 64, top: 0, bottom: 0, justifyContent: 'center', right: 12 } : { position: 'absolute', left: 13, bottom: 11, right: 12 }}>
              <Text style={{ fontFamily: F.semi, fontSize: 14, color: C.text }}>{t.t}</Text>
              <Text style={{ fontFamily: F.regular, fontSize: 11.5, color: C.tag, marginTop: 1 }}>{t.s}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

// ---- the settings for one challenge, all on one screen: preview card, then big chips ----
const TYPES: Record<string, string> = { count: 'A number that grows', checkin: 'Did it or not', best: 'Best entry wins', score: 'A score', pool: 'One shared goal', bingo: 'Bingo board' };
const CAD: Record<string, string> = { daily: 'Every day', weekly: 'Once a week', monthly: 'Once a month' };
const POT_SHORT: Record<string, string> = { winner: 'Winner takes all', split: 'Split', dinner: 'Group dinner', top3: 'Top three' };
const UNITS: Record<string, string[]> = { count: ['reps', 'push-ups', 'squats', 'minutes'], score: ['minutes', 'points', 'km'], pool: ['km', 'hours', 'pages'] };
const PICK_NEXT: Record<string, string> = { anyone: 'Anyone', winner: 'Winner', random: 'Random friend' };
function setUnit(d: any, v: string) { const same = String(d.name || '').trim().toLowerCase() === String(d.unit || '').trim().toLowerCase(); d.unit = v; if (!d.name || same) d.name = cap(v); }
function previewLine(d: any) {
  const k = kindKey(d), r = R(d), u = d.unit || '', n = Number(d.days) || 30;
  const often = ({ daily: 'every day', weekly: 'once a week', monthly: 'once a month' } as any)[r.cadence];
  if (k === 'count') { const a = Number(d.start) || 0, b = Number(d.step) || 0; return `${fmt(a)}${u ? ' ' + u : ''} today, ${fmt(a + b)} tomorrow, ${fmt(a + b * (n - 1))} on day ${n}`; }
  if (k === 'best') return `Post one ${often === 'every day' ? 'a day' : often.replace('once ', '')}. Friends pick the best.`;
  if (k === 'checkin') return `Did it or not, ${often}. Friends say if it counts.`;
  if (k === 'score') return `Log ${u || 'a score'} ${often}. ${r.better === 'low' ? 'Lowest' : 'Highest'} wins.`;
  if (k === 'pool') return `Everyone adds up to ${fmt(Number(d.goal) || 0)}${u ? ' ' + u : ''} together`;
  return `${(d.squares || []).filter(Boolean).length} squares to tick off. Lines win.`;
}

export type EditorOpts = { draft: any; title: string; sendLabel: string; extra?: (d: any, redraw: () => void) => any; onSend: (draft: any) => Promise<boolean>; today: string };
// The settings open as their own screen (slides in from the right). The screen that opens it hands over
// what to edit and what "send" does through here.
let pending: EditorOpts | null = null;
export function openEditor(o: EditorOpts) { pending = o; router.push('/editor'); }
export function EditorScreen() {
  const [opts] = useState(() => pending);
  if (!opts) return <View style={{ flex: 1, backgroundColor: C.bg }}><LinkBtn style={{ margin: 60 }} label="‹ Back" onPress={() => router.back()} /></View>;
  return <Editor opts={opts} onClose={() => router.back()} />;
}
function Editor({ opts, onClose }: { opts: EditorOpts; onClose: () => void }) {
  const ins = useSafeAreaInsets();
  const { sheet } = useUI();
  const [d] = useState(() => opts.draft);
  const [, bump] = useState(0);
  const redraw = () => bump(x => x + 1);
  const [sending, setSending] = useState(false);
  const k = kindKey(d), r = R(d);
  const set = (key: string, v: any) => { d[key] = v; redraw(); };
  const n = Number(d.days) || 30, preset = [7, 14, 30].includes(n);
  const from = d.startDate === opts.today ? 'from today' : 'from ' + short(d.startDate);
  const stakeKey = d.potAmount ? 'pot' : (/^bragging/i.test(d.stake || '') ? 'brag' : /buys dinner/i.test(d.stake || '') ? 'dinner' : 'custom');
  const amt = Number(d.potAmount) || 0, cur = r.currency, ends = d.potEndings || [];
  const chips = (items: [string, string, boolean, () => void][], g4 = false) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {items.map(([key, label, on, fn]) => <OChip key={key} label={label} on={on} onPress={fn} center={g4} style={g4 ? { flexBasis: '22%', flexGrow: 1 } : undefined} />)}
    </View>
  );
  const typeIn = (key: string) => {
    const num = key === 'slipFee' || key === 'potAmount';
    const label = ({ potAmount: `Each person puts in (${cur})`, unit: 'Counted in', slipFee: `Pay for each slip (${cur})`, stake: 'Your own stake' } as any)[key];
    const ph = ({ potAmount: '15', unit: 'Laps', slipFee: '3', stake: 'Loser cooks for everyone' } as any)[key];
    const start = key === 'stake' && /^(bragging rights|last place buys dinner)$/i.test(d.stake || '') ? '' : String(d[key] || '');
    sheet(close => <TypeSheet label={label} ph={ph} num={num} start={start} onDone={v => { if (v) { if (key === 'unit') setUnit(d, v); else d[key] = num ? Number(v) : v; if (key === 'stake') d.potAmount = 0; } close(); redraw(); }} />);
  };
  const setType = (v: string) => { d.kind = v === 'best' ? 'checkin' : v; d.scoring = v === 'best' ? 'best' : 'complete'; if (v === 'pool' && !Number(d.goal)) d.goal = 100; if (v === 'bingo' && !(d.squares || []).length) d.squares = TEMPLATES.find(t => t.id === 'bingo')!.ch.squares!.slice(); redraw(); };
  const fee = Number(d.slipFee) || 0;
  const stakeLine = d.potAmount ? `${cur}${fmt(d.potAmount)} pot` : (d.stake || 'Bragging rights');
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ paddingTop: ins.top + 4, paddingHorizontal: 20, height: ins.top + 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <LinkBtn label="‹ Back" onPress={onClose} />
        <Muted style={{ fontSize: 13 }}>{opts.title}</Muted>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 + ins.bottom, maxWidth: 520, width: '100%', alignSelf: 'center' }}>
        <Glass b={['b1', 'b2', 'b3']} radius={28} style={{ marginTop: 10 }} inner={{ padding: 22, paddingHorizontal: 20, paddingBottom: 18 }}>
          <TextInput value={d.name} onChangeText={v => set('name', v)} maxLength={30} placeholder="Name it" placeholderTextColor="rgba(230,237,242,0.45)" autoFocus={d.tpl === 'own'} keyboardAppearance="dark"
            style={{ fontFamily: F.head, fontSize: 30, color: C.text, padding: 0, letterSpacing: -0.5 }} />
          <Text style={{ fontFamily: F.regular, fontSize: 15.5, color: C.chipText, marginTop: 8, lineHeight: 21 }}>{previewLine(d)}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginTop: 16 }}>
            <Text style={{ fontFamily: F.regular, fontSize: 13.5, color: C.ice }}>{n} days · {from}</Text>
            <Text numberOfLines={1} style={{ fontFamily: F.regular, fontSize: 13.5, color: C.ice, flexShrink: 1 }}>{stakeLine}</Text>
          </View>
        </Glass>

        {d.tpl === 'own' ? <><OLab>How it works</OLab>{chips(Object.entries(TYPES).map(([v, t]) => [v, t, k === v, () => setType(v)]))}</> : null}
        <OLab>Duration</OLab>
        {chips([...[7, 14, 30].map(x => [String(x), `${x} days`, n === x, () => set('days', x)] as [string, string, boolean, () => void]),
          ['other', preset ? 'Other' : `${n} days`, !preset, () => sheet(close => <DaysSheet start={d.startDate} days={n} onDone={v => { close(); set('days', v); }} />)]], true)}
        {k === 'count' ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><OLab>Start with</OLab><Stepper value={d.start} by={5} onChange={v => set('start', v)} /></View>
            <View style={{ flex: 1 }}><OLab>Increments</OLab><Stepper value={d.step} by={5} onChange={v => set('step', v)} /></View>
          </View>
        ) : null}
        {k === 'checkin' || k === 'best' ? <><OLab>How often</OLab>{chips(Object.entries(CAD).map(([v, t]) => [v, t, r.cadence === v, () => set('cadence', v)]))}</> : null}
        {k === 'score' ? <><OLab>Who wins</OLab>{chips([['low', 'Lowest, like a time', r.better === 'low', () => set('better', 'low')], ['high', 'Highest, like points', r.better === 'high', () => set('better', 'high')]])}</> : null}
        {k === 'pool' ? <><OLab>Group goal{d.unit ? ' in ' + d.unit : ''}</OLab><Stepper value={d.goal} by={50} onChange={v => set('goal', v)} /></> : null}
        {k === 'bingo' ? <><OLab>Squares</OLab>{chips([['sq', `${(d.squares || []).filter(Boolean).length} squares · edit`, false, () => sheet(close => <SquaresSheet squares={d.squares || []} onDone={v => { close(); set('squares', v); }} />)]])}</> : null}
        {d.tpl !== 'own' && (k === 'checkin' || k === 'best') ? <><OLab>How you win</OLab>{chips([['c', 'Friends say if it counts', k === 'checkin', () => set('scoring', 'complete')], ['b', 'Friends pick the best', k === 'best', () => set('scoring', 'best')]])}</> : null}
        {k === 'score' || k === 'pool' ? <><OLab>How often</OLab>{chips(Object.entries(CAD).map(([v, t]) => [v, t, r.cadence === v, () => set('cadence', v)]))}</> : null}
        {UNITS[k] ? (() => { const list = UNITS[k].includes(d.unit) || !d.unit ? UNITS[k] : [d.unit, ...UNITS[k]]; return <><OLab>Counted in</OLab>{chips([...list.map(u => [u, cap(u), d.unit === u, () => { setUnit(d, u); redraw(); }] as [string, string, boolean, () => void]), ['other', 'Other', false, () => typeIn('unit')]])}</>; })() : null}
        {['checkin', 'best', 'bingo'].includes(k) ? <><OLab>Proof</OLab>{chips([['optional', 'Photo or note', r.proof === 'optional', () => set('proof', 'optional')], ['photo', 'Photo needed', r.proof === 'photo', () => set('proof', 'photo')]])}</> : null}
        {['count', 'checkin', 'best', 'score'].includes(k) && r.cadence !== 'monthly' ? <><OLab>{r.cadence === 'weekly' ? 'Weeks you can skip' : 'Rest days'}</OLab>{chips([0, 1, 2, 3, 4, 5].map(x => [String(x), x === 0 ? 'None' : String(x), (Number(d.buffers) || 0) === x, () => set('buffers', x)]))}</> : null}

        <Text style={{ fontFamily: F.head, fontSize: 22, color: C.text, letterSpacing: -0.3, marginTop: 34 }}>Stakes</Text>
        <View style={{ marginTop: 14 }}>{chips([
          ['brag', 'Bragging rights', stakeKey === 'brag', () => { d.potAmount = 0; set('stake', 'Bragging rights'); }],
          ['dinner', 'Last buys dinner', stakeKey === 'dinner', () => { d.potAmount = 0; set('stake', 'Last place buys dinner'); }],
          ['pot', 'Pot', stakeKey === 'pot', () => { if (!Number(d.potAmount)) d.potAmount = 10; if ((d.potEndings || []).length !== 1) d.potEndings = ['winner']; redraw(); }],
          ['own', stakeKey === 'custom' ? d.stake : 'Write your own', stakeKey === 'custom', () => typeIn('stake')],
        ])}</View>
        {stakeKey === 'pot' ? (
          <>
            <OLab>Each person puts in</OLab>
            {chips([...[5, 10, 20].map(x => [String(x), cur + x, amt === x, () => set('potAmount', x)] as [string, string, boolean, () => void]), ['o', [5, 10, 20].includes(amt) ? 'Other' : cur + fmt(amt), ![5, 10, 20].includes(amt), () => typeIn('potAmount')]], true)}
            <OLab>How it ends</OLab>
            {chips(Object.entries(POT_SHORT).map(([v, t]) => [v, t, ends.length === 1 && ends[0] === v, () => set('potEndings', [v])]))}
          </>
        ) : null}
        <OLab>Pay for each slip</OLab>
        {chips([...[0, 1, 2, 5].map(x => [String(x), x ? cur + x : 'Nothing', fee === x, () => set('slipFee', x)] as [string, string, boolean, () => void]),
          [1, 2, 5, 0].includes(fee) ? ['o', 'Other', false, () => typeIn('slipFee')] : ['o', cur + fmt(fee), true, () => typeIn('slipFee')]])}
        <OLab>Who picks the next challenge</OLab>
        {chips(Object.entries(PICK_NEXT).map(([v, t]) => [v, t, r.nextPicker === v, () => set('nextPicker', v)]))}

        {opts.extra?.(d, redraw)}
        <Cta style={{ marginTop: 22 }} label={opts.sendLabel} busy={sending} onPress={async () => { setSending(true); const ok = await opts.onSend(d); setSending(false); if (ok) onClose(); }} />
      </ScrollView>
    </View>
  );
}

function TypeSheet({ label, ph, num, start, onDone }: { label: string; ph: string; num: boolean; start: string; onDone: (v: string) => void }) {
  const [v, setV] = useState(start);
  return <View><H3>{label}</H3><Input autoFocus value={v} onChangeText={setV} placeholder={ph} keyboardType={num ? 'decimal-pad' : 'default'} maxLength={60} style={{ marginTop: 14 }} onSubmitEditing={() => onDone(v.trim())} /><Cta label="Done" style={{ marginTop: 12 }} onPress={() => onDone(v.trim())} /></View>;
}
function DaysSheet({ start, days, onDone }: { start: string; days: number; onDone: (n: number) => void }) {
  const [n, setN] = useState(days);
  return (
    <View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><H3>Duration</H3><Muted style={{ fontSize: 14 }}>{short(start)} to {short(addDays(start, n - 1))}</Muted></View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 16 }}>
        {Array.from({ length: 30 }, (_, i) => i + 1).map(i => (
          <Pressable key={i} onPress={() => { tap(); setN(i); }} style={{ width: '12.4%', aspectRatio: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: i === n ? C.light : i < n ? '#163c4a' : '#0c1519', borderWidth: i <= n ? 0 : 1, borderColor: C.line }}>
            <Text style={{ fontFamily: i === n ? F.bold : F.medium, fontSize: 15, color: i === n ? C.bg : i < n ? C.text : C.muted }}>{i}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={{ fontFamily: F.head, fontSize: 26, color: C.text, marginTop: 14 }}>{n} days</Text>
      <Cta label="Done" style={{ marginTop: 14 }} onPress={() => onDone(n)} />
    </View>
  );
}
function SquaresSheet({ squares, onDone }: { squares: string[]; onDone: (v: string[]) => void }) {
  const [v, setV] = useState(squares.join('\n'));
  return (
    <View>
      <H3>Bingo squares</H3><Muted style={{ marginTop: 4 }}>One per line. 4, 9 or 16 of them.</Muted>
      <Input value={v} onChangeText={setV} multiline style={{ marginTop: 12, minHeight: 240, textAlignVertical: 'top', lineHeight: 22 }} />
      <Cta label="Done" style={{ marginTop: 12 }} onPress={() => onDone(v.split('\n').map(x => x.trim()).filter(Boolean))} />
    </View>
  );
}

// Group name / your name fields for a brand-new group.
export function NewGroupFields({ g, onChange }: { g: { groupName: string; yourName: string }; onChange: () => void }) {
  return (
    <>
      <OLab>Your group</OLab>
      <BigInput defaultValue={g.groupName} onChangeText={t => { g.groupName = t; onChange(); }} placeholder="Group name, like Ten-a-Day Club" maxLength={40} />
      <BigInput defaultValue={g.yourName} onChangeText={t => { g.yourName = t; onChange(); }} placeholder="Your name" maxLength={24} style={{ marginTop: 8 }} />
    </>
  );
}
