import React from 'react';
import { Text, View } from 'react-native';
import { currentChapter, daysBetween, ledger, outcome, potFor, potState, R } from '../lib/logic';
import { dinners, fmt, plural, short } from '../lib/format';
import { C, F, T } from '../lib/theme';
import { useGroup } from '../lib/group';
import { Avatar, Between, Glass, H1, H2, H3, Muted, Plain, Row, Sec, Tag } from '../ui/kit';
import { kindKey, lastAllMade, money, periodWord, PotCard, RollCard, scoreText, useNameOf } from './shared';
import { ListRow } from './Today';

export function Standings() {
  const { gid, group, members, today, me } = useGroup();
  const nameOf = useNameOf();
  const ch = currentChapter(group.chapters, today);
  if (!ch) return null;
  const r = R(ch), k = kindKey(ch), started = today >= ch.startDate, over = today > ch.endDate;
  const asOf = over ? ch.endDate : today;
  const out = outcome(ch, members, asOf), rows = out.rows;
  const pot = potFor(group.chapters, members, ch);
  const led = ledger(group.chapters, members, today).reverse();
  const left = daysBetween(today, ch.endDate) + 1;
  const pw = periodWord(ch);
  const pv = potState(ch, members, started ? asOf : null);
  const title = k === 'pool' ? 'Group\ntotal' : k === 'best' || k === 'bingo' ? "Who's\nwinning" : 'Who buys\ndinner';
  const tagWhen = over ? `Final · ${short(ch.endDate)}` : started ? `${plural(left, 'day')} left` : `Starts ${short(ch.startDate)}`;
  const mline = { fontSize: 13.5, marginTop: 14, lineHeight: 20 };
  const isMe = (x: any) => x.id === me?.memberId;
  let card;
  if (!started) card = <><Tag>{tagWhen}</Tag><H2 style={{ marginTop: 12 }}>Nobody yet.</H2><Muted style={{ ...mline, marginTop: 10 }}>{r.stake}. This time it's {dinners(pot)}.</Muted></>;
  else if (k === 'pool') card = <><Tag>Together · {tagWhen}</Tag><Row style={{ alignItems: 'baseline', gap: 8, marginTop: 16 }}><Text style={[T.num, { fontSize: 40 }]}>{fmt(out.poolTotal)}</Text><Muted>of {fmt(r.goal)} {r.unit}</Muted></Row><Muted style={{ ...mline, marginTop: 12 }}>{out.poolDone ? 'Goal reached.' : `${r.stake} if the group falls short.`}</Muted></>;
  else if (out.owes && k !== 'best' && k !== 'bingo') card = (
    <>
      <Tag>Last place · {tagWhen}</Tag>
      <Row style={{ marginTop: 16, gap: 14 }}><Avatar m={out.owes} gid={gid} size={62} /><View style={{ flex: 1 }}><H1 style={{ fontSize: 34 }}>{nameOf(out.owes)}</H1><Muted style={{ marginTop: 4 }}>{plural(out.owes.missed, `missed ${pw}`, `missed ${pw}s`)} · {scoreText(ch, out.owes)}</Muted></View></Row>
      <Muted style={mline}>{over ? `Buys ${dinners(pot)}.` : `If nobody misses a ${pw}, the ${dinners(pot)} carries over to next month.`}</Muted>
    </>
  );
  else if (out.winner && (k === 'best' || k === 'bingo')) card = (
    <>
      <Tag>In front · {tagWhen}</Tag>
      <Row style={{ marginTop: 16, gap: 14 }}><Avatar m={out.winner} gid={gid} size={62} /><View style={{ flex: 1 }}><H1 style={{ fontSize: 34 }}>{nameOf(out.winner)}</H1><Muted style={{ marginTop: 4 }}>{scoreText(ch, out.winner)}</Muted></View></Row>
      <Muted style={mline}>{out.owes ? `${nameOf(out.owes)} ${isMe(out.owes) ? 'are' : 'is'} last and ${over ? (isMe(out.owes) ? 'buy' : 'buys') : 'would buy'} ${dinners(pot)}.` : 'Everyone is level at the bottom.'}</Muted>
    </>
  );
  else if (over && out.allMade) card = <><Tag>{tagWhen}</Tag><H2 style={{ marginTop: 12 }}>Everyone made it.</H2><Muted style={{ ...mline, marginTop: 10 }}>Nobody pays. {out.groupDinner ? 'The group voted for dinner together.' : `Unless the group votes for dinner now, it rolls over to ${dinners(pot + 1)} next month.`}</Muted></>;
  else card = <><Tag>{tagWhen}</Tag><H2 style={{ marginTop: 12 }}>Everyone's on track.</H2><Muted style={{ ...mline, marginTop: 10 }}>If it stays that way, nobody pays. At the end you all vote: dinner together, or roll it over to {dinners(pot + 1)} next month.</Muted></>;
  const sub = (x: any) => k === 'count' || k === 'checkin' || k === 'score'
    ? <Text style={T.sub}>{x.missed ? <Text style={{ color: C.warn }}>{fmt(x.missed)} missed</Text> : `${x.streak}-${pw} streak`}{r.slipFee && x.missed ? ` · owes ${money(ch, x.missed * r.slipFee)}` : ''}</Text>
    : <Text style={T.sub}>{k === 'best' ? `${plural(x.favs, 'pick')} from friends` : k === 'bingo' ? plural(x.lines, 'line') : `${Math.round(out.poolTotal ? x.total / out.poolTotal * 100 : 0)}% of the total`}</Text>;
  const big = (x: any) => k === 'best' ? x.wins : k === 'bingo' ? x.total : k === 'score' ? (x.avg == null ? '–' : fmt(Math.round(x.avg * 10) / 10)) : fmt(x.total);
  const rc = lastAllMade(group, members, today);
  const note = ({ count: `Fewest missed ${pw}s first, then most ${r.unit}.`, checkin: `Fewest missed ${pw}s first. A post counts unless more friends say no than yes.`, best: `Most ${pw}s won first, then most picks.`, score: `Fewest missed first, then the ${r.better === 'low' ? 'lowest' : 'highest'} average.`, pool: 'Biggest share first.', bingo: 'Most lines first, then most squares.' } as any)[k];
  return (
    <View>
      <H1 style={{ marginTop: 26 }}>{title}</H1>
      <Glass b={['b1', 'b3']} style={{ marginTop: 20 }} inner={{ padding: 20 }}>{card}</Glass>
      {rc ? <RollCard c={rc} /> : null}
      {r.slipFee ? <Plain style={{ marginTop: 12 }}><Between><View><H3>Slip pot</H3><Muted style={{ fontSize: 12.5, marginTop: 2 }}>{money(ch, r.slipFee)} for every missed {pw}</Muted></View><Text style={[T.num, { fontSize: 26 }]}>{money(ch, out.pot)}</Text></Between></Plain> : null}
      {pv ? <PotCard ch={ch} pv={pv} /> : null}
      <View style={{ marginTop: 12 }}>
        {rows.map((x: any, i: number) => (
          <ListRow key={x.id} last={i === rows.length - 1}>
            <Text style={{ width: 16, color: C.dim, fontSize: 14, fontFamily: F.regular }}>{i + 1}</Text>
            <Avatar m={members.find(m => m.id === x.id)} gid={gid} size={46} ring={isMe(x)} />
            <View style={{ flex: 1 }}><Text numberOfLines={1} style={T.nm}>{nameOf(x)}</Text>{sub(x)}</View>
            <Text style={[T.num, { fontSize: 22 }]}>{big(x)}</Text>
          </ListRow>
        ))}
      </View>
      <Text style={{ fontFamily: F.regular, fontSize: 12, color: C.dim, marginTop: 6 }}>{note}</Text>
      {led.length ? (
        <>
          <Sec title="Past months" />
          {led.map((l: any, i: number) => (
            <ListRow key={l.chapter.id} last={i === led.length - 1}>
              <View style={{ flex: 1 }}><Text style={T.nm}>{l.chapter.name}</Text><Text style={T.sub}>{short(l.chapter.startDate)} to {short(l.chapter.endDate)}{l.winner ? ` · ${l.winner} won` : ''}</Text></View>
              <View style={{ alignItems: 'flex-end' }}>
                {l.owes ? <Text style={{ fontFamily: F.regular, fontSize: 13, color: C.text }}>{l.owes} <Text style={{ color: C.muted }}>bought {dinners(l.pot)}</Text></Text> : <Text style={{ fontFamily: F.regular, fontSize: 13, color: C.ice }}>rolled over</Text>}
                {l.money ? <Text style={T.sub}>{money(l.chapter, l.money)} pot</Text> : null}
              </View>
            </ListRow>
          ))}
        </>
      ) : null}
    </View>
  );
}
