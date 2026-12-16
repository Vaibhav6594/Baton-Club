import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { GroupProvider, useGroup } from '../../lib/group';
import { api, inviteUrl } from '../../lib/api';
import { currentChapter, potState } from '../../lib/logic';
import { plural, short } from '../../lib/format';
import { C } from '../../lib/theme';
import { Avatar, BigInput, Chips, Cta, Faces, Glass, H1, H2, Icon, LinkBtn, Muted, Page, Plain, Row, tap, Tag, Top, useUI } from '../../ui/kit';
import { Today } from '../../screens/Today';
import { Standings } from '../../screens/Standings';
import { GroupTab, JoinLinkSheet } from '../../screens/GroupTab';
import { PotCard, ruleChips } from '../../screens/shared';
import { openEditor } from '../../screens/Editor';

export default function GroupRoute() {
  const { gid, me, tab } = useLocalSearchParams<{ gid: string; me?: string; tab?: string }>();
  return <GroupProvider gid={String(gid)}><GroupScreen meParam={me} startTab={tab} /></GroupProvider>;
}

function GroupScreen({ meParam, startTab }: { meParam?: string; startTab?: string }) {
  const g = useGroup();
  const { toast } = useUI();
  const [tab, setTab] = useState(startTab === 'group' || startTab === 'table' ? startTab : 'today');
  const scroll = useRef<any>(null);
  useEffect(() => { if (startTab === 'group' || startTab === 'table' || startTab === 'today') setTab(startTab); }, [startTab]);
  // A personal link (…/g/<id>#me=<member>.<token>) signs this phone in as you.
  useEffect(() => {
    if (!meParam) return;
    const [memberId, token] = String(meParam).split('.');
    if (memberId && token) g.signIn({ memberId, token }).then(() => { router.setParams({ me: undefined } as any); toast('Signed in on this phone'); });
  }, [meParam]); // eslint-disable-line react-hooks/exhaustive-deps

  if (g.loading) return <Page><Top /></Page>;
  if (g.error || !g.group) return (
    <Page>
      <Top />
      <H1 style={{ marginTop: 200 }}>Hmm.</H1>
      <Muted style={{ marginTop: 10 }}>{g.error || 'Something went wrong'}</Muted>
      <LinkBtn style={{ marginTop: 18 }} label="Start a new group" onPress={() => router.replace('/start')} />
    </Page>
  );
  if (!g.me || !g.meM) return <Join />;

  const ch = currentChapter(g.group.chapters, g.today);
  const invite = async () => {
    const url = inviteUrl(g.gid);
    try { await Share.share({ message: `Join ${g.group.name} on Baton Club ${url}`, url }); } catch { /* closed */ }
  };
  const go = (t: string) => { tap(); setTab(t); scroll.current?.scrollTo({ y: 0, animated: false }); };
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Page ref={scroll} tabbar>
        <Top right={tab !== 'group' && ch ? ch.name : undefined} />
        {tab === 'today' ? <Today onInvite={invite} onSetNext={() => go('group')} />
          : tab === 'table' ? <Standings />
          : <GroupTab openEditor={openEditor} onInvite={invite} />}
      </Page>
      <TabBar tab={tab} onTab={go} />
    </View>
  );
}

function TabBar({ tab, onTab }: { tab: string; onTab: (t: string) => void }) {
  const { gid, meM } = useGroup();
  const ins = useSafeAreaInsets();
  const btn = (k: string, inner: any) => {
    const on = tab === k;
    return (
      <Pressable key={k} onPress={() => onTab(k)} accessibilityLabel={k} style={{ width: 56, height: 56, borderRadius: 18, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: on ? 'rgba(172,191,205,0.42)' : 'rgba(255,255,255,0.12)' }}>
        {on ? <LinearGradient colors={['#2d6b7c', '#123b49']} style={StyleSheet.absoluteFill} />
          : <BlurView intensity={40} tint="dark" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(24,32,42,0.82)' }]} />}
        <View>{inner(on)}</View>
      </Pressable>
    );
  };
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 22 + ins.bottom, flexDirection: 'row', justifyContent: 'center', gap: 10,
      shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 15, shadowOffset: { width: 0, height: 10 } }}>
      {btn('today', (on: boolean) => Icon.home(on ? '#fff' : '#c9dadf'))}
      {btn('table', (on: boolean) => Icon.chart(on ? '#fff' : '#c9dadf'))}
      {btn('group', () => <Avatar m={meM} gid={gid} size={34} />)}
    </View>
  );
}

// You're invited: the challenge, who's in, the pot, and your name.
function Join() {
  const { gid, group, members, today, signIn } = useGroup();
  const { toast, sheet } = useUI();
  const [name, setName] = useState('');
  const [pick, setPick] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ch = currentChapter(group.chapters, today);
  const pv = ch && potState(ch, members, null);
  const join = async () => {
    if (!name.trim()) return toast('Your name, please');
    if (pv && !pv.fixed && !pick) return toast('Tap how the pot should end first');
    setBusy(true);
    try {
      const d = await api(`groups/${gid}/join`, { name, potChapter: ch?.id, potVote: pick });
      await signIn({ memberId: d.member.id, token: d.token });
      toast("You're in. Add a photo so friends see you.");
      router.setParams({ tab: 'group' } as any);
    } catch (e: any) { toast(e.message); } finally { setBusy(false); }
  };
  return (
    <Page>
      <Top />
      <Tag style={{ marginTop: 80 }}>You're invited to</Tag>
      <H1 style={{ marginTop: 8 }}>{group.name}</H1>
      {ch ? (
        <Glass b={['b1', 'b2']} style={{ marginTop: 22 }}>
          <Tag>{short(ch.startDate)} to {short(ch.endDate)}</Tag>
          <H2 style={{ marginTop: 10 }}>{ch.name}</H2>
          <Chips items={ruleChips(ch)} />
        </Glass>
      ) : null}
      <Row style={{ marginTop: 18, gap: 12 }}><Faces members={members} gid={gid} /><Muted style={{ fontSize: 13 }}>{plural(members.length, 'friend')} in</Muted></Row>
      {pv ? <PotCard ch={ch} pv={pv} joining pick={pick} onPick={setPick} /> : null}
      {group.closed ? (
        <>
          <Plain style={{ marginTop: 26 }}><Muted style={{ fontSize: 14, color: C.text, lineHeight: 21 }}>This group is closed to new people. Ask a friend in it to open it again.</Muted></Plain>
          <LinkBtn style={{ marginTop: 18 }} label="Start a new group" onPress={() => router.replace('/start')} />
        </>
      ) : (
        <View style={{ marginTop: 26 }}>
          <Muted style={{ fontSize: 12, marginBottom: 6 }}>Your name</Muted>
          <BigInput value={name} onChangeText={setName} maxLength={24} autoComplete="given-name" textContentType="givenName" returnKeyType="join" onSubmitEditing={join} />
          <Cta label="Join" busy={busy} style={{ marginTop: 14 }} onPress={join} />
        </View>
      )}
      <LinkBtn style={{ marginTop: 22, alignSelf: 'center' }} label="Already in this group? Paste your personal link" onPress={() => sheet(close => <JoinLinkSheet onOpen={x => { close(); router.replace(`/g/${x}`); }} />)} />
    </Page>
  );
}
