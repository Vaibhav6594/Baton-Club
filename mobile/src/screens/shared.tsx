import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { ENDINGS, outcome, potFor, R, restWord, rollChoice } from '../lib/logic';
import { cap, dinners, fmt, plural, short } from '../lib/format';
import { C, F } from '../lib/theme';
import { useGroup } from '../lib/group';
import { Avatar, Cta, Glass, H3, Muted, Pills, Row, RPill, Tag, Between, tap } from '../ui/kit';

export const KLABEL: Record<string, string> = { count: 'A number that grows', checkin: 'Did it', best: 'Best entry wins', score: 'Score', pool: 'Group pool', bingo: 'Bingo board' };
export const kindKey = (ch: any) => { const r = R(ch); return r.kind === 'checkin' && r.scoring === 'best' ? 'best' : r.kind; };
export const money = (ch: any, n: number) => `${R(ch).currency}${fmt(n)}`;
export const periodWord = (ch: any) => ({ daily: 'day', weekly: 'week', monthly: 'month' } as any)[R(ch).cadence];

export function ruleChips(ch: any): string[] {
  const r = R(ch), out: string[] = [];
  const cad = ({ daily: 'Every day', weekly: 'Once a week', monthly: 'Once this month' } as any)[r.cadence];
  if (r.kind === 'count') out.push(r.step ? `Start at ${fmt(r.start)}, add ${fmt(r.step)} a day` : `${fmt(r.start)} ${r.unit} a day`);
  else if (r.kind === 'bingo') out.push(`${r.squares.length} squares`, 'Any order');
  else out.push(cad);
  if (kindKey(ch) === 'best') out.push('Friends pick the best');
  if (r.kind === 'checkin' && r.scoring !== 'best') out.push('Friends say if it counts');
  if (r.kind === 'score') out.push(r.better === 'low' ? 'Lowest wins' : 'Highest wins', `in ${r.unit}`);
  if (r.kind === 'pool') out.push(`Together to ${fmt(r.goal)} ${r.unit}`);
  if ((r.kind === 'checkin' || r.kind === 'bingo') && r.proof === 'photo') out.push('Photo needed');
  if (r.buffers) out.push(plural(r.buffers, restWord(ch)));
  if (r.slipFee) out.push(`${money(ch, r.slipFee)} per slip`);
  out.push(r.stake);
  if (r.nextPicker === 'winner') out.push('Winner picks next'); else if (r.nextPicker === 'random') out.push('Random pick for next');
  return out;
}

export function scoreText(ch: any, x: any, shortForm?: boolean) {
  const r = R(ch), k = kindKey(ch);
  if (!x || x.total == null) return '–';
  if (k === 'best') return shortForm ? plural(x.wins, 'win') : `${plural(x.wins, 'win')} · ${plural(x.favs, 'pick')}`;
  if (k === 'pool') return `${fmt(x.total)} ${r.unit}`;
  if (k === 'bingo') return shortForm ? `${x.total} squares` : `${plural(x.total, 'square')} · ${plural(x.lines, 'line')}`;
  if (k === 'score') return x.avg == null ? 'no entries' : `avg ${fmt(Math.round(x.avg * 10) / 10)} ${r.unit}`;
  if (k === 'checkin') return shortForm ? `${x.total} done` : plural(x.total, 'check-in');
  return `${fmt(x.total)} ${r.unit}`;
}

export function useNameOf() {
  const { me } = useGroup();
  return (m: any) => m?.id === me?.memberId ? 'You' : m?.name;
}

// Everyone made it: was the last finished challenge one where the group votes dinner-or-roll-over?
export function lastAllMade(group: any, members: any[], today: string) {
  const ended = group.chapters.filter((c: any) => c.endDate < today).sort((a: any, b: any) => b.endDate.localeCompare(a.endDate))[0];
  if (!ended || R(ended).kind === 'pool' || (R(ended).kind === 'checkin' && R(ended).scoring === 'best')) return null;
  const next = group.chapters.find((c: any) => c.startDate > ended.endDate);
  if (next && today > next.endDate) return null;
  return outcome(ended, members, ended.endDate).allMade ? ended : null;
}

// The pot: amount, how it ends, who's in and who has paid. Friends pay each other outside the app.
export function PotCard({ ch, pv, joining, pick, onPick }: { ch: any; pv: any; joining?: boolean; pick?: string | null; onPick?: (k: string) => void }) {
  const { gid, meM, today, post } = useGroup();
  const nameOf = useNameOf();
  const cur = pv.currency;
  const mine = meM?.pot?.[ch.id];
  const chosen = joining ? pick : mine?.vote;
  const most = Math.max(1, ...Object.values(pv.tally as Record<string, number>));
  const over = today > ch.endDate;
  const goes = pv.goesTo && pv.ending !== 'dinner'
    ? (pv.goesTo.length ? `${pv.goesTo.map(nameOf).join(', ')} ${over ? 'get' : 'would get'} ${cur}${fmt(Math.floor(pv.total / pv.goesTo.length))}${pv.goesTo.length > 1 ? ' each' : ''}` : 'Nobody qualifies yet')
    : pv.ending === 'dinner' ? `${cur}${fmt(pv.total)} goes on a group dinner` : '';
  const vote = (k: string) => joining ? onPick?.(k) : post('pot', { chapterId: ch.id, vote: mine?.vote === k ? null : k });
  return (
    <Glass b={['b2', 'b4']} style={{ marginTop: 16 }}>
      <Between><Tag>Pot</Tag><Text style={{ fontFamily: F.num, fontSize: 24, color: C.text }}>{cur}{fmt(pv.total)}</Text></Between>
      {pv.fixed ? (
        <>
          <H3 style={{ marginTop: 12 }}>How it ends</H3>
          <Text style={{ fontFamily: F.medium, fontSize: 15, color: C.text, marginTop: 6 }}>{(ENDINGS as any)[pv.ending]}</Text>
          <Muted style={{ fontSize: 12.5, marginTop: 8, lineHeight: 18 }}>{joining ? `Everyone in the group puts in ${cur}${fmt(pv.amount)}. ` : ''}{goes ? goes + '.' : ''}</Muted>
        </>
      ) : (
        <>
          <H3 style={{ marginTop: 12 }}>{joining ? 'How should it end? Tap one.' : 'How it ends'}</H3>
          <View style={{ marginTop: 10, gap: 8 }}>
            {pv.endings.map((k: string) => (
              <Pressable key={k} onPress={() => { tap(); vote(k); }} style={{ overflow: 'hidden', paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14, backgroundColor: chosen === k ? '#132433' : C.plain, borderWidth: 1, borderColor: chosen === k ? 'rgba(172,191,205,0.7)' : C.line }}>
                <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${pv.tally[k] / most * 100}%`, backgroundColor: 'rgba(89,150,167,0.16)' }} />
                <Between><Text style={{ fontFamily: chosen === k ? F.semi : F.medium, fontSize: 14, color: C.text }}>{chosen === k ? '✓ ' : ''}{(ENDINGS as any)[k]}</Text><Muted style={{ fontSize: 13 }}>{pv.tally[k]}</Muted></Between>
              </Pressable>
            ))}
          </View>
          <Muted style={{ fontSize: 12.5, marginTop: 10, lineHeight: 18 }}>{pv.ending ? `Leading: ${(ENDINGS as any)[pv.ending]}.` : 'No votes yet.'} Most taps wins. {goes ? goes + '.' : ''}</Muted>
        </>
      )}
      {joining ? null : (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14 }}>
            {pv.inn.map((m: any) => (
              <Row key={m.id} style={{ gap: 6, paddingVertical: 4, paddingLeft: 4, paddingRight: 9, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' }}>
                <Avatar m={m} gid={gid} size={20} />
                <Text style={{ fontFamily: F.regular, fontSize: 12, color: C.chipText }}>{nameOf(m)} · <Text style={{ color: pv.paid.includes(m) ? C.chipText : C.warn }}>{pv.paid.includes(m) ? 'paid' : 'owes'}</Text></Text>
              </Row>
            ))}
          </View>
          {mine?.paid ? (
            <Row style={{ marginTop: 14, gap: 8 }}>
              <View style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 999, backgroundColor: 'rgba(89,150,167,0.18)', borderWidth: 1, borderColor: 'rgba(172,191,205,0.3)' }}>
                <Text style={{ fontFamily: F.semi, fontSize: 15, color: C.ice }}>✓ Paid {cur}{fmt(pv.amount)}</Text>
              </View>
              <RPill solid label="Undo" onPress={() => post('pot', { chapterId: ch.id, paid: false })} />
            </Row>
          ) : mine || (pv.fixed && meM)
            ? <Cta label={`Mark ${cur}${fmt(pv.amount)} paid`} style={{ marginTop: 14 }} onPress={() => post('pot', { chapterId: ch.id, paid: true })} />
            : <Muted style={{ fontSize: 12.5, marginTop: 12 }}>Tap an ending to join the pot.</Muted>}
        </>
      )}
    </Glass>
  );
}

// Everyone made it: dinner now, or roll it over? Shown after a challenge ends, until the next one ends.
export function RollCard({ c }: { c: any }) {
  const { group, members, meM, me, post } = useGroup();
  const v = rollChoice(c, members), mine = meM?.roll?.[c.id], pot = potFor(group.chapters, members, c);
  const setter = members.find(m => m.id === c.setBy);
  const tieLine = setter ? `; if it's a tie, ${setter.id === me?.memberId ? 'you decide' : `${setter.name} decides`} as the setter` : '';
  const send = (k: string) => post('roll', { chapterId: c.id, vote: mine === k ? null : k });
  return (
    <Glass b={['b2', 'b3']} style={{ marginTop: 16 }}>
      <Tag>{c.name} · everyone made it</Tag>
      <H3 style={{ marginTop: 10 }}>Dinner now, or roll it over?</H3>
      <Muted style={{ fontSize: 13, marginTop: 6, lineHeight: 19 }}>Nobody owes. Roll over and next month is {dinners(pot + 1)}. Most taps wins{tieLine}.</Muted>
      {v.tie ? <Muted style={{ fontSize: 12.5, marginTop: 6 }}>It's a tie, so it goes {v.choice === 'dinner' ? 'to dinner' : 'to roll over'}{setter?.roll?.[c.id] ? ", the setter's pick" : ' until the setter picks'}.</Muted> : null}
      <Pills cols={2} style={{ marginTop: 14 }} items={[
        { label: `Dinner now · ${v.dinner}`, pri: mine === 'dinner', onPress: () => send('dinner') },
        { label: `Roll over · ${v.roll}`, pri: mine === 'roll', onPress: () => send('roll') },
      ]} />
    </Glass>
  );
}

export const restLabel = (ch: any) => cap(restWord(ch));
export { short };
