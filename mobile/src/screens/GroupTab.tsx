import React, { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { addDays, groupNamer, groupOwner, nextSetter, R } from '../lib/logic';
import { plural, short } from '../lib/format';
import { C, F, T } from '../lib/theme';
import { useGroup } from '../lib/group';
import { api, inviteUrl, parseLink } from '../lib/api';
import { groupNames, myGroups, saveName } from '../lib/identity';
import { pickPhoto } from '../lib/photo';
import { Avatar, Chips, Cta, Glass, H2, H3, Icon, Input, Lb, LinkBtn, Muted, Plain, Row, RPill, Sec, Tag, useUI } from '../ui/kit';
import { KLABEL, kindKey, ruleChips } from './shared';
import { draftOf, draftToChapter, EditorOpts, newDraft, Tiles, tplTitle } from './Editor';
import { ListRow } from './Today';

export function GroupTab({ openEditor, onInvite }: { openEditor: (o: EditorOpts) => void; onInvite: () => void }) {
  const { gid, group, members, today, meM, me, post } = useGroup();
  const { toast, sheet, confirm } = useUI();
  const all = [...group.chapters].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const upcoming = all.find(c => c.startDate > today);
  const last = all[all.length - 1];
  const who = nextSetter(group.chapters, members, today);
  const editable = upcoming && (!upcoming.setBy || upcoming.setBy === meM.id || R(all[all.indexOf(upcoming) - 1] || {}).nextPicker === 'anyone');
  const canAdd = !upcoming && !who.pending && (!who.id || who.id === meM.id);
  const owner = groupOwner(group, members) === meM.id;
  const namer = groupNamer(group, members, today) === meM.id;
  const startNext = last && last.endDate >= today ? addDays(last.endDate, 1) : today;
  const nameOf = (m: any) => m?.id === meM.id ? 'you' : m?.name || 'a friend';

  let nextInfo: any = null;
  if (upcoming) nextInfo = (
    <Glass b={['b3', 'b2']}>
      <Tag>Next up · starts {short(upcoming.startDate)}</Tag>
      <H2 style={{ marginTop: 10 }}>{upcoming.name}</H2>
      <Muted style={{ fontSize: 13, marginTop: 6 }}>{KLABEL[kindKey(upcoming)]}{upcoming.setBy ? ` · set by ${nameOf(members.find(m => m.id === upcoming.setBy))}` : ''}</Muted>
      <Chips items={ruleChips(upcoming)} />
    </Glass>
  );
  else if (who.pending) nextInfo = <Plain><Text style={[T.body, { fontSize: 14, lineHeight: 21 }]}>The winner of {last.name} picks the next challenge once it ends on {short(last.endDate)}.</Text></Plain>;
  else if (who.id && who.id !== meM.id) nextInfo = <Plain style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Avatar m={members.find(m => m.id === who.id)} gid={gid} size={40} /><Text style={[T.body, { fontSize: 14, flex: 1 }]}>{who.name} picks the next challenge{who.mode === 'random' ? ' (random pick)' : ''}.</Text></Plain>;
  else if (who.id === meM.id) nextInfo = <Plain><Text style={[T.body, { fontSize: 14 }]}>{who.mode === 'random' ? 'The random pick landed on you.' : 'You won, so you pick.'} Set the next challenge below.</Text></Plain>;

  const send = (up: any) => async (draft: any) => { const ok = await post('chapter', { chapter: draftToChapter(draft), editId: up?.id }); if (ok) toast(up ? 'Saved' : 'Sent. Everyone will see it.'); return ok; };

  const changePhoto = async () => {
    try { const p = await pickPhoto(600); if (!p) return; toast('Uploading…'); if (await post('avatar', { photo: p.dataUrl })) toast('Looking good'); }
    catch (e: any) { toast(e.message || 'That photo did not work'); }
  };
  const copyMyLink = async () => { await Clipboard.setStringAsync(`${inviteUrl(gid)}#me=${me!.memberId}.${me!.token}`); toast('Copied. Open it on your other phone.'); };

  return (
    <View>
      {namer ? <EditableTitle value={group.name} big onSave={async name => { if (await post('groupname', { name })) { saveName(gid, name); toast('Group renamed'); return true; } return false; }} />
        : <Text style={[T.h1, { marginTop: 26 }]}>{group.name}</Text>}
      <Glass b={['b1', 'b4']} style={{ marginTop: 20 }} inner={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Pressable onPress={changePhoto}>
          <Avatar m={meM} gid={gid} size={74} />
          <View style={{ position: 'absolute', right: -4, bottom: -4, width: 28, height: 28, borderRadius: 14, backgroundColor: C.light, alignItems: 'center', justifyContent: 'center' }}>{Icon.cam(C.bg, 15)}</View>
        </Pressable>
        <View style={{ flex: 1 }}>
          <EditableTitle value={meM.name} onSave={name => post('rename', { name })} />
          {meM.avatar ? null : <Muted style={{ fontSize: 12.5, marginTop: 6 }}>Add a photo so friends see your face</Muted>}
        </View>
      </Glass>
      <Cta style={{ marginTop: 14 }} icon={Icon.share()} label="Share the invite link" onPress={onInvite} />

      <Sec title={plural(members.length, 'friend')} />
      {members.map((m, i) => (
        <ListRow key={m.id} last={i === members.length - 1}>
          <Avatar m={m} gid={gid} size={42} />
          <View style={{ flex: 1 }}><Text numberOfLines={1} style={T.nm}>{m.name}{m.id === meM.id ? <Text style={{ color: C.muted }}> (you)</Text> : null}</Text><Text style={T.sub}>Joined {short(m.joinDate)}</Text></View>
          {owner && m.id !== meM.id ? <RPill label="Remove" onPress={async () => {
            if (await confirm(`Remove ${m.name}?`, "Their logs, posts and photos go too. The group also closes to new people, so they can't come back with the invite link. You can open it again any time.", `Remove ${m.name}`))
              if (await post('remove', { targetId: m.id })) toast(`${m.name} removed. Group closed to new people.`);
          }} /> : null}
        </ListRow>
      ))}
      {owner ? <Lb style={{ marginTop: 10 }} label={group.closed ? 'Closed to new people · Open again' : 'Close group to new people'} onPress={async () => { const closed = !group.closed; if (await post('lock', { closed })) toast(closed ? 'Closed. The invite link lets nobody new in.' : 'Open again. The invite link works.'); }} />
        : group.closed ? <Text style={{ fontFamily: F.regular, fontSize: 12.5, color: C.dim, marginTop: 10 }}>This group is closed to new people.</Text> : null}

      <Sec title={'Next\nchallenge'} />
      {nextInfo}
      {editable ? <Lb style={{ marginTop: 12 }} label="Change it" onPress={() => openEditor({ draft: draftOf(upcoming), title: upcoming.name, sendLabel: 'Save changes', onSend: send(upcoming), today })} />
        : canAdd ? <View style={{ marginTop: nextInfo ? 18 : 0 }}><Tiles onPick={id => openEditor({ draft: newDraft(id, { startDate: startNext }), title: tplTitle(id), sendLabel: 'Send to the group', onSend: send(null), today })} /></View> : null}

      <YourGroups current={gid} />
      <Row style={{ marginTop: 10 }}>
        <Lb style={{ flex: 1 }} label="Start a new group" onPress={() => router.push('/start')} />
        <Lb style={{ flex: 1 }} label="Join with a link" onPress={() => sheet(close => <JoinLinkSheet onOpen={g => { close(); router.push(`/g/${g}`); }} />)} />
      </Row>

      <Plain style={{ marginTop: 26 }}>
        <H3>Using another phone?</H3>
        <Muted style={{ fontSize: 13, marginTop: 6, lineHeight: 19 }}>This is your personal link. Keep it to yourself: it signs in as you, on the website or in the app.</Muted>
        <Lb style={{ marginTop: 12 }} label="Copy my personal link" onPress={copyMyLink} />
        <LinkBtn style={{ alignSelf: 'center', marginTop: 14 }} label="Someone else has it? Get a new link" onPress={async () => {
          if (await confirm('Get a new personal link?', 'The old link stops working, so anyone who had it is signed out. This phone stays signed in. Copy the new link to your other phones.', 'Get a new link'))
            if (await post('resetlink', {})) toast('Done. The old link no longer works.');
        }} />
      </Plain>
    </View>
  );
}

// Tap the name itself to change it. Done or tapping away saves.
function EditableTitle({ value, onSave, big }: { value: string; onSave: (v: string) => Promise<boolean>; big?: boolean }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  const save = async () => { const n = v.replace(/\s+/g, ' ').trim(); if (!n || n === value) return setV(value); if (!(await onSave(n))) setV(value); };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: big ? 26 : 0 }}>
      <TextInput value={v} onChangeText={setV} onEndEditing={save} onSubmitEditing={save} returnKeyType="done" blurOnSubmit maxLength={big ? 40 : 24} keyboardAppearance="dark"
        style={[big ? T.h1 : T.h3, { flexShrink: 1, padding: 0, paddingBottom: 2, borderBottomWidth: 2, borderStyle: 'dashed', borderBottomColor: 'rgba(172,191,205,0.22)' }]} />
      {big ? <Text style={{ marginTop: 8, fontSize: 18, color: 'rgba(172,191,205,0.55)' }}>✎</Text> : null}
    </View>
  );
}

function YourGroups({ current }: { current: string }) {
  const [list, setList] = useState<{ g: string; name: string }[]>([]);
  useEffect(() => {
    let alive = true;
    (async () => {
      const ids = await myGroups(), names = await groupNames();
      if (alive) setList(ids.map(g => ({ g, name: names[g] || 'Loading…' })));
      for (const g of ids.filter(x => !names[x])) {
        try { const d = await api('groups/' + g); saveName(g, d.group.name); if (alive) setList(l => l.map(x => x.g === g ? { ...x, name: d.group.name } : x)); }
        catch { if (alive) setList(l => l.filter(x => x.g !== g)); }
      }
    })();
    return () => { alive = false; };
  }, [current]);
  return (
    <>
      <Sec title="Your groups" />
      {list.map((x, i) => (
        <ListRow key={x.g} last={i === list.length - 1}>
          <Pressable style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }} onPress={() => { if (x.g !== current) router.replace(`/g/${x.g}`); }}>
            <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.mid, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.head, color: C.text, fontSize: 16 }}>{x.name.slice(0, 1).toUpperCase()}</Text></View>
            <Text numberOfLines={1} style={[T.nm, { flex: 1 }]}>{x.name}</Text>
            <Text style={{ fontFamily: F.regular, fontSize: 13, color: x.g === current ? C.ice : C.muted }}>{x.g === current ? 'Open now' : 'Open ›'}</Text>
          </Pressable>
        </ListRow>
      ))}
    </>
  );
}

export function JoinLinkSheet({ onOpen }: { onOpen: (gid: string) => void }) {
  const { toast } = useUI();
  const [v, setV] = useState('');
  const open = () => { const p = parseLink(v); if (!p) return toast('That does not look like a Baton Club invite link'); onOpen(p.me ? `${p.gid}?me=${p.me.memberId}.${p.me.token}` : p.gid); };
  return (
    <View>
      <H3>Join another group</H3>
      <Muted style={{ marginTop: 4 }}>Paste the invite link a friend sent you, or your own personal link.</Muted>
      <Input autoFocus value={v} onChangeText={setV} placeholder="baton-club.netlify.app/g/…" autoCapitalize="none" autoCorrect={false} style={{ marginTop: 14 }} onSubmitEditing={open} />
      <Cta label="Open it" style={{ marginTop: 12 }} onPress={open} />
    </View>
  );
}
