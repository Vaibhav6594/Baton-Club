import React, { useRef } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { api } from '../lib/api';
import { setLast, setMe } from '../lib/identity';
import { deviceTz } from '../lib/format';
import { todayIn } from '../lib/logic';
import { H1, LinkBtn, Muted, Page, Top, useUI } from '../ui/kit';
import { draftToChapter, newDraft, NewGroupFields, openEditor, Tiles, tplTitle } from '../screens/Editor';
import { JoinLinkSheet } from '../screens/GroupTab';

// Start a new group: pick a template, tweak it, name the group and yourself.
export default function Start() {
  const { toast, sheet } = useUI();
  const g = useRef({ groupName: '', yourName: '' }).current;
  const tz = deviceTz(), today = todayIn(tz);
  const open = (id: string) => openEditor({
    draft: newDraft(id, { startDate: today }), title: tplTitle(id), sendLabel: 'Create the group', today,
    extra: () => <NewGroupFields g={g} onChange={() => {}} />,
    onSend: async draft => {
      if (!g.groupName.trim() || !g.yourName.trim()) { toast('Group name and your name, please'); return false; }
      try {
        const d = await api('groups', { groupName: g.groupName, yourName: g.yourName, tz, chapter: draftToChapter(draft) });
        await setMe(d.group.id, { memberId: d.member.id, token: d.token }); await setLast(d.group.id);
        router.dismissAll?.();
        router.replace(`/g/${d.group.id}?tab=group`);
        toast('Group made. Add your photo, then send the invite.');
        return false; // the screen is already gone
      } catch (e: any) { toast(e.message); return false; }
    },
  });
  return (
    <Page>
      <Top />
      <H1 style={{ marginTop: 28 }}>Start from one</H1>
      <Muted style={{ marginTop: 10, fontSize: 14.5, lineHeight: 21 }}>One shared board for your group. Each friend logs on their own phone, and everyone sees it straight away.</Muted>
      <LinkBtn style={{ marginTop: 10 }} label="Got an invite link? Paste it here" onPress={() => sheet(close => <JoinLinkSheet onOpen={x => { close(); router.push(`/g/${x}`); }} />)} />
      <View style={{ marginTop: 18 }}><Tiles onPick={open} /></View>
    </Page>
  );
}
