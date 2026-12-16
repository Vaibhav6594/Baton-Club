import AsyncStorage from '@react-native-async-storage/async-storage';

// Who you are in each group lives only on this phone, the same way the website keeps it in the browser.
export type Me = { memberId: string; token: string };
const idKey = (g: string) => 'baton:' + g;
const NAMES = 'baton-names';
const LAST = 'baton-last';

export async function getMe(g: string): Promise<Me | null> {
  try { const v = await AsyncStorage.getItem(idKey(g)); return v ? JSON.parse(v) : null; } catch { return null; }
}
export const setMe = (g: string, v: Me) => AsyncStorage.setItem(idKey(g), JSON.stringify(v));
export const forgetMe = (g: string) => AsyncStorage.removeItem(idKey(g));

export async function myGroups(): Promise<string[]> {
  const keys = await AsyncStorage.getAllKeys();
  const ids = keys.filter(k => k.startsWith('baton:')).map(k => k.slice(6));
  const out: string[] = [];
  for (const g of ids) if ((await getMe(g))?.memberId) out.push(g);
  return out;
}
export async function groupNames(): Promise<Record<string, string>> {
  try { return JSON.parse((await AsyncStorage.getItem(NAMES)) || '{}'); } catch { return {}; }
}
export async function saveName(g: string, n: string) {
  const m = await groupNames(); if (m[g] !== n) { m[g] = n; await AsyncStorage.setItem(NAMES, JSON.stringify(m)); }
}
export const getLast = () => AsyncStorage.getItem(LAST);
export const setLast = (g: string) => AsyncStorage.setItem(LAST, g);
