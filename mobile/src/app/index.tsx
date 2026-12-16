import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Redirect } from 'expo-router';
import { getLast, myGroups } from '../lib/identity';
import { C } from '../lib/theme';

// Opening the app goes straight back to your group. With no group on this phone yet, you see the start screen.
export default function Home() {
  const [go, setGo] = useState<string | null>(null);
  useEffect(() => { (async () => { const mine = await myGroups(), last = await getLast(); setGo((last && mine.includes(last) ? last : mine[0]) || ''); })(); }, []);
  if (go === null) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  return <Redirect href={go ? `/g/${go}` : '/start'} />;
}
