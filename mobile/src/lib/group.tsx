import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { api } from './api';
import { getMe, Me, saveName, setLast, setMe } from './identity';
import { fmt } from './format';
import { currentChapter, R, todayIn } from './logic';
import { useUI } from '../ui/kit';

export type GroupState = {
  gid: string; group: any; members: any[]; today: string; me: Me | null; meM: any;
  error: string | null; loading: boolean;
  post: (action: string, body?: object) => Promise<boolean>;
  reload: () => Promise<void>;
  signIn: (me: Me) => Promise<void>;
  patchMe: (m: any) => void;
  busy: React.MutableRefObject<boolean>;
};
const Ctx = createContext<GroupState>(null as any);
export const useGroup = () => useContext(Ctx);

// One group's live board: loads it, refreshes every 8 seconds while the app is open (like the website),
// and says so when a friend logs something while you're looking.
export function GroupProvider({ gid, children }: { gid: string; children: any }) {
  const { toast } = useUI();
  const [st, setSt] = useState<{ group: any; members: any[]; today: string; me: Me | null; error: string | null; loading: boolean }>({ group: null, members: [], today: '', me: null, error: null, loading: true });
  const ref = useRef(st); ref.current = st;
  const lastRaw = useRef('');
  const busy = useRef(false);

  const load = useCallback(async (first = false) => {
    try {
      const d = await api('groups/' + gid);
      const raw = JSON.stringify(d), today = todayIn(d.group.tz);
      if (!first && raw === lastRaw.current && today === ref.current.today) return;
      lastRaw.current = raw;
      const cur = ref.current;
      if (!first && cur.members.length) announce(cur.members, d.members, d.group, cur.me?.memberId, toast);
      let me = first ? await getMe(gid) : cur.me;
      if (me && !d.members.some((x: any) => x.id === me!.memberId)) me = null;
      if (me) setLast(gid);
      saveName(gid, d.group.name);
      setSt({ group: d.group, members: d.members, today, me, error: null, loading: false });
    } catch (e: any) {
      if (first || !ref.current.group) setSt(s => ({ ...s, error: e.message, loading: false }));
    }
  }, [gid, toast]);

  useEffect(() => { lastRaw.current = ''; setSt({ group: null, members: [], today: '', me: null, error: null, loading: true }); load(true); }, [gid, load]);
  useEffect(() => {
    const t = setInterval(() => { if (AppState.currentState === 'active' && !busy.current) load(); }, 8000);
    const sub = AppState.addEventListener('change', s => { if (s === 'active') load(); });
    return () => { clearInterval(t); sub.remove(); };
  }, [load]);

  const patchMe = useCallback((m: any) => setSt(s => ({ ...s, members: s.members.map(x => x.id === m.id ? m : x) })), []);
  const post = useCallback(async (action: string, body: object = {}) => {
    busy.current = true;
    try {
      const d = await api(`groups/${gid}/${action}`, { ...ref.current.me, ...body });
      setSt(s => {
        let me = s.me, members = s.members, group = s.group;
        if (d.token && me) { me = { ...me, token: d.token }; setMe(gid, me); }
        if (d.member) members = members.map(x => x.id === d.member.id ? d.member : x);
        if (d.members) members = d.members;
        if (d.group) group = { ...group, ...d.group };
        return { ...s, me, members, group };
      });
      return true;
    } catch (e: any) { toast(e.message); return false; }
    finally { busy.current = false; }
  }, [gid, toast]);
  const signIn = useCallback(async (me: Me) => { await setMe(gid, me); await setLast(gid); lastRaw.current = ''; await load(true); }, [gid, load]);

  const meM = st.members.find(m => m.id === st.me?.memberId) || null;
  return <Ctx.Provider value={{ gid, ...st, meM, post, reload: () => load(), signIn, patchMe, busy }}>{children}</Ctx.Provider>;
}

function announce(before: any[], after: any[], group: any, myId: string | undefined, toast: (m: string) => void) {
  const ch = currentChapter(group.chapters, todayIn(group.tz)); if (!ch) return;
  const r = R(ch), msgs: string[] = [];
  for (const m of after) {
    if (m.id === myId) continue;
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
