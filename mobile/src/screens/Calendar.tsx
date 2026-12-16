import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { addDays, daysBetween, memberStats, periods, R, restWord } from '../lib/logic';
import { cap, fmt, plural, short } from '../lib/format';
import { C, F } from '../lib/theme';
import { useGroup } from '../lib/group';
import { Avatar, H3, Muted, Plain, Row, tap } from '../ui/kit';
import { kindKey, periodWord } from './shared';

// "Day by day": friend chips, then a week strip you scroll sideways one week at a time.
// His marks: logged = filled circle, rest day = outline circle, missed = double coral circle, future plain.
export function Calendar({ ch, who, setWho, sel, setSel }: { ch: any; who: string; setWho: (id: string) => void; sel: string | null; setSel: (k: string) => void }) {
  const { gid, members, today, me } = useGroup();
  const k = kindKey(ch), r = R(ch), daily = r.cadence === 'daily';
  const rows = useMemo(() => {
    const m: Record<string, Record<string, any>> = {};
    for (const x of members) m[x.id] = Object.fromEntries(memberStats(ch, x, today, members).days.map((d: any) => [d.key || d.date, d]));
    return m;
  }, [ch, members, today]);
  const ps = periods(ch);
  const lastKey = (ps.filter((p: any) => p.start <= today).pop() || ps[0]).key;
  const selKey = ps.some((p: any) => p.key === sel) ? sel! : lastKey;
  const people = [...members].sort((a, b) => Number(b.id === me?.memberId) - Number(a.id === me?.memberId));
  const wm = members.find(m => m.id === who);

  const chips = (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }}>
      {people.map(m => {
        const on = m.id === who;
        return (
          <Pressable key={m.id} onPress={() => { tap(); setWho(m.id); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5, paddingLeft: 5, paddingRight: 14, borderRadius: 999, backgroundColor: on ? C.text : C.field, borderWidth: 1, borderColor: on ? C.text : C.fieldLine }}>
            <Avatar m={m} gid={gid} size={30} />
            <Text style={{ fontFamily: on ? F.semi : F.medium, fontSize: 14.5, color: on ? C.bg : C.text }}>{m.id === me?.memberId ? 'You' : m.name}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );

  let detail: any = null;
  if (!(k === 'count' && daily) && wm) {
    const p = ps.find((x: any) => x.key === selKey);
    const when = daily ? new Date(selKey + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }) : `${cap(periodWord(ch))} of ${short(p.start)}`;
    detail = (
      <Plain style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar m={wm} gid={gid} size={44} />
        <View style={{ flex: 1 }}><Muted style={{ fontSize: 13 }}>{when}</Muted><H3 style={{ marginTop: 2, fontSize: 17 }}>{who === me?.memberId ? 'You' : wm.name}: {calText(ch, rows[who]?.[selKey])}</H3></View>
      </Plain>
    );
  }

  return (
    <View>
      <H3 style={{ marginTop: 22 }}>Day by day</H3>
      <View style={{ marginTop: 10 }}>{chips}</View>
      {daily ? <WeekStrip ch={ch} row={rows[who] || {}} sel={selKey} onSel={setSel} /> : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
          {ps.map((p: any, i: number) => {
            const c = calCell(ch, rows[who]?.[p.key]), now = p.start <= today && today <= p.end;
            return (
              <Pressable key={p.key} onPress={() => { tap(); setSel(p.key); }} style={{ flexBasis: '48%', flexGrow: 1, height: 78, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 14, backgroundColor: c.c === 'ok' ? '#1a4b58' : '#0b1418', borderWidth: p.key === selKey ? 2 : now ? 1.5 : 1, borderColor: p.key === selKey ? C.text : now ? C.steel : '#16252b', opacity: c.c === 'fut' ? 0.4 : 1 }}>
                <Text style={{ fontFamily: F.regular, fontSize: 12, color: C.muted }}>{cap(periodWord(ch))} {i + 1} · {short(p.start)}</Text>
                <Text style={{ fontFamily: c.c === 'rest' ? F.medium : F.num, fontSize: c.c === 'rest' ? 12 : 22, color: c.c === 'miss' ? C.warn : c.c === 'rest' ? C.ice : C.text }}>{c.v || '·'}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
      {detail}
    </View>
  );
}

function WeekStrip({ ch, row, sel, onSel }: { ch: any; row: Record<string, any>; sel: string; onSel: (k: string) => void }) {
  const { today } = useGroup();
  const k = kindKey(ch);
  const weeks: string[] = []; for (let m = ch.startDate; m <= ch.endDate; m = addDays(m, 7)) weeks.push(m);
  const weekOf = (d: string) => Math.max(0, Math.min(weeks.length - 1, Math.floor(daysBetween(ch.startDate, d) / 7)));
  const [w, setW] = useState(weekOf(sel));
  const [width, setWidth] = useState(0);
  const sc = useRef<any>(null);
  useEffect(() => { if (width) sc.current?.scrollTo({ x: w * width, animated: false }); }, [width]); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (i: number) => { const n = Math.max(0, Math.min(weeks.length - 1, i)); setW(n); sc.current?.scrollTo({ x: n * width, animated: true }); };
  const line = { height: 1, backgroundColor: 'rgba(255,255,255,0.07)' };
  const arrow = (dir: number) => (
    <Pressable disabled={dir < 0 ? w === 0 : w === weeks.length - 1} onPress={() => { tap(); go(w + dir); }} hitSlop={8}
      style={{ position: 'absolute', top: 0, bottom: 0, [dir < 0 ? 'left' : 'right']: 0, width: 32, alignItems: 'center', justifyContent: 'center', zIndex: 2, opacity: (dir < 0 ? w === 0 : w === weeks.length - 1) ? 0.3 : 1 }}>
      <Text style={{ fontSize: 24, color: C.text }}>{dir < 0 ? '‹' : '›'}</Text>
    </Pressable>
  );
  return (
    <View style={{ marginTop: 14 }}>
      <View style={line} />
      <Text style={{ textAlign: 'center', fontFamily: F.semi, fontSize: 14, color: C.chipText, marginTop: 12, marginBottom: 6 }}>Week {w + 1}</Text>
      <View style={{ paddingHorizontal: 34, paddingBottom: 12 }}>
        {arrow(-1)}{arrow(1)}
        <View onLayout={e => setWidth(e.nativeEvent.layout.width)}>
          {width ? (
            <ScrollView ref={sc} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={e => setW(Math.round(e.nativeEvent.contentOffset.x / width))}>
              {weeks.map(mon => (
                <View key={mon} style={{ width, flexDirection: 'row' }}>
                  {Array.from({ length: 7 }, (_, i) => addDays(mon, i)).map(dt => {
                    if (dt > ch.endDate) return <View key={dt} style={{ flex: 1 }} />;
                    const d = row[dt], c = calCell(ch, d);
                    const logged = k === 'count' ? (d?.today ? d.count > 0 : d?.met) : k === 'checkin' ? (d?.today ? !!d.checkin : d?.met) : k === 'best' ? !!d?.checkin : d?.count != null;
                    const st = !d || d.future || d.before ? 'fut' : d.landing ? 'rest' : logged ? 'log' : (!d.today && k !== 'pool') ? 'miss' : 'none';
                    const isSel = dt === sel, isNow = dt === today;
                    return (
                      <Pressable key={dt} onPress={() => { tap(); onSel(dt); }} style={{ flex: 1, alignItems: 'center', gap: 5, paddingVertical: 4 }}>
                        <Text style={{ fontFamily: F.medium, fontSize: 11.5, color: C.muted }}>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][(new Date(dt + 'T12:00:00Z').getUTCDay() + 6) % 7]}</Text>
                        <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 2,
                          borderColor: st === 'rest' ? C.ice : st === 'miss' ? C.warn : 'transparent', backgroundColor: st === 'log' ? C.text : 'transparent',
                          ...(st === 'miss' ? { outlineColor: C.warn, outlineWidth: 2, outlineOffset: 2, outlineStyle: 'solid' } as any : null),
                          ...(isNow ? { shadowColor: C.steel, shadowOpacity: 0.9, shadowRadius: 3, shadowOffset: { width: 0, height: 0 } } : null) }}>
                          <Text style={{ fontFamily: F.semi, fontSize: 14.5, color: st === 'log' ? C.bg : st === 'fut' ? '#3b5057' : st === 'none' ? C.muted : C.text }}>{Number(dt.slice(8))}</Text>
                        </View>
                        <Text numberOfLines={1} style={{ fontFamily: isSel ? F.semi : F.regular, fontSize: 10.5, height: 13, lineHeight: 13, color: st === 'miss' ? C.warn : isSel ? C.text : C.muted }}>{st === 'rest' ? 'Rest' : st === 'miss' ? 'Missed' : st === 'log' ? c.v : ''}</Text>
                        <View style={{ width: 16, height: 3, borderRadius: 2, backgroundColor: isSel ? C.steel : 'transparent' }} />
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </ScrollView>
          ) : <View style={{ height: 84 }} />}
        </View>
      </View>
      <View style={line} />
    </View>
  );
}

export function calCell(ch: any, d: any): { v: string; c: string } {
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
function calText(ch: any, d: any) {
  const k = kindKey(ch), r = R(ch);
  if (!d || d.future) return 'Not yet'; if (d.before) return 'Not in the group yet';
  if (d.landing) return `${cap(restWord(ch))}${d.count ? ` · ${fmt(d.count)} ${r.unit}` : ''}`;
  if (k === 'count') return `${fmt(d.count || 0)} of ${fmt(d.target)} ${r.unit}`;
  if (k === 'best') return d.checkin ? (d.won ? 'Posted · won' : `Posted · ${plural(d.favs || 0, 'pick')}`) : d.today ? 'Not posted yet' : 'Missed';
  if (k === 'checkin') return d.met ? 'Done' : d.checkin ? 'Posted · friends said no' : d.today ? 'Not yet' : 'Missed';
  return d.count == null ? (d.today ? 'Not yet' : 'Nothing logged') : `${fmt(d.count)} ${r.unit}`;
}
export { Row };
