import React, { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import {
  ActivityIndicator, Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleProp,
  StyleSheet, Text, TextInput, TextStyle, View, ViewStyle,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { C, F, T } from '../lib/theme';
import { photoUrl } from '../lib/api';

export const tap = () => { if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); };

// ---- text ----
export const H1 = (p: { children: any; style?: StyleProp<TextStyle> }) => <Text style={[T.h1, p.style]}>{p.children}</Text>;
export const H2 = (p: { children: any; style?: StyleProp<TextStyle> }) => <Text style={[T.h2, p.style]}>{p.children}</Text>;
export const H3 = (p: { children: any; style?: StyleProp<TextStyle>; numberOfLines?: number }) => <Text numberOfLines={p.numberOfLines} style={[T.h3, p.style]}>{p.children}</Text>;
export const Tag = (p: { children: any; style?: StyleProp<TextStyle> }) => <Text style={[T.tag, p.style]}>{p.children}</Text>;
export const Muted = (p: { children: any; style?: StyleProp<TextStyle>; numberOfLines?: number }) => <Text numberOfLines={p.numberOfLines} style={[T.muted, p.style]}>{p.children}</Text>;
export const Body = (p: { children: any; style?: StyleProp<TextStyle>; numberOfLines?: number }) => <Text numberOfLines={p.numberOfLines} style={[T.body, p.style]}>{p.children}</Text>;

// ---- glass tiles: dark card with soft, blurred patches of blue behind ----
const BLOBS: Record<string, { w: number; h: number; l: number; t: number; c: string; o: number }> = {
  b1: { w: 60, h: 70, l: -8, t: -12, c: C.mid, o: 0.8 },
  b2: { w: 45, h: 60, l: 42, t: 0, c: C.steel, o: 0.45 },
  b3: { w: 60, h: 80, l: 35, t: -25, c: C.deep, o: 0.9 },
  b4: { w: 40, h: 50, l: 0, t: 30, c: C.ice, o: 0.28 },
};
export function Blobs({ b = ['b1', 'b2'] }: { b?: string[] }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none" pointerEvents="none">
      <Defs>
        {b.map(k => (
          <RadialGradient key={k} id={id + k} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0" stopColor={BLOBS[k].c} stopOpacity={BLOBS[k].o} />
            <Stop offset="0.55" stopColor={BLOBS[k].c} stopOpacity={BLOBS[k].o * 0.8} />
            <Stop offset="1" stopColor={BLOBS[k].c} stopOpacity={0} />
          </RadialGradient>
        ))}
      </Defs>
      {b.map(k => { const s = BLOBS[k]; return <Ellipse key={k} cx={s.l + s.w / 2} cy={s.t + s.h / 2} rx={s.w * 0.62} ry={s.h * 0.62} fill={`url(#${id + k})`} />; })}
    </Svg>
  );
}
export function Glass({ b = ['b1', 'b2'], children, style, inner, radius = 22 }: { b?: string[]; children?: any; style?: StyleProp<ViewStyle>; inner?: StyleProp<ViewStyle>; radius?: number }) {
  return (
    <View style={[s.glass, { borderRadius: radius }, style]}>
      <Blobs b={b} />
      <LinearGradient colors={['rgba(5,8,12,0)', 'rgba(5,8,12,0.72)']} locations={[0.25, 1]} style={StyleSheet.absoluteFill} pointerEvents="none" />
      <View style={[{ padding: 18, paddingTop: 16 }, inner]}>{children}</View>
    </View>
  );
}
export const Plain = ({ children, style }: { children: any; style?: StyleProp<ViewStyle> }) => <View style={[s.plain, style]}>{children}</View>;

// Two tiles at the top of Today: a small round badge, a big value and a label.
export function GlassTile({ icon, value, label, v = 0 }: { icon: any; value: any; label: string; v?: number }) {
  const b = [['b1', 'b2'], ['b3', 'b4'], ['b1', 'b3']][v % 3];
  return (
    <Glass b={b} style={{ flex: 1 }} inner={{ minHeight: 150, justifyContent: 'space-between' }}>
      <View style={s.gico}>{typeof icon === 'string' || typeof icon === 'number' ? <Text style={{ fontFamily: F.semi, fontSize: 11.5, color: C.text }}>{icon}</Text> : icon}</View>
      <View>
        <Text style={[T.num, { fontSize: 30, lineHeight: 32, marginTop: 28 }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
        <Text style={{ fontFamily: F.regular, fontSize: 13, color: C.muted, marginTop: 5 }}>{label}</Text>
      </View>
    </Glass>
  );
}

// ---- people ----
const TONES = [['#7a5a6e', '#3e2c38'], ['#5c7a68', '#2b3d33'], ['#5f7388', '#2c3a48'], ['#7d6a56', '#3d3329'], ['#4f6f86', '#24394a'], ['#6c6482', '#332f42']];
function hashStr(x: string) { let h = 0; for (const c of String(x)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
const initials = (n: string) => String(n || '?').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?';
export function Avatar({ m, gid, size = 44, ring, faded, plain }: { m: any; gid: string; size?: number; ring?: boolean; faded?: boolean; plain?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  if (!m) return null;
  const st: ViewStyle = {
    width: size, height: size, borderRadius: size / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
    borderWidth: plain ? 0 : ring ? 2 : 1.5, borderColor: ring ? C.ice : 'rgba(255,255,255,0.75)', opacity: faded ? 0.45 : 1,
  };
  if (m.avatar) return <View style={st}><Image source={{ uri: photoUrl(gid, m.avatar) }} style={{ width: '100%', height: '100%' }} contentFit="cover" contentPosition={{ top: '30%' } as any} transition={150} /></View>;
  const [a, b] = TONES[hashStr(m.id || m.name) % TONES.length];
  return (
    <View style={st}>
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100">
        <Defs><RadialGradient id={'a' + id} cx="35%" cy="30%" rx="75%" ry="75%"><Stop offset="0" stopColor={a} /><Stop offset="1" stopColor={b} /></RadialGradient></Defs>
        <Circle cx="50" cy="50" r="50" fill={`url(#a${id})`} />
      </Svg>
      <Text style={{ fontFamily: F.semi, color: '#fff', fontSize: Math.round(size * 0.36) }}>{initials(m.name)}</Text>
    </View>
  );
}
export function Faces({ members, gid, n = 8, size = 34 }: { members: any[]; gid: string; n?: number; size?: number }) {
  return <View style={{ flexDirection: 'row' }}>{members.slice(0, n).map((m, i) => <View key={m.id} style={{ marginLeft: i ? -8 : 0 }}><Avatar m={m} gid={gid} size={size} /></View>)}</View>;
}

// ---- buttons ----
export function Cta({ label, onPress, disabled, icon, style, busy }: { label: string; onPress?: () => any; disabled?: boolean; icon?: any; style?: StyleProp<ViewStyle>; busy?: boolean }) {
  return (
    <Pressable onPress={() => { tap(); onPress?.(); }} disabled={disabled || busy} style={({ pressed }) => [s.cta, (disabled || busy) && { opacity: 0.5 }, pressed && { opacity: 0.85 }, style]}>
      {busy ? <ActivityIndicator color={C.bg} /> : <>{icon}<Text style={{ fontFamily: F.semi, fontSize: 15.5, color: C.bg }}>{label}</Text></>}
    </Pressable>
  );
}
export function Lb({ label, onPress, style, on }: { label: string; onPress?: () => any; style?: StyleProp<ViewStyle>; on?: boolean }) {
  return (
    <Pressable onPress={() => { tap(); onPress?.(); }} style={({ pressed }) => [s.lb, on && { backgroundColor: C.light }, pressed && { opacity: 0.8 }, style]}>
      <Text style={{ fontFamily: F.semi, fontSize: 15.5, color: on ? C.bg : C.text, textAlign: 'center' }}>{label}</Text>
    </Pressable>
  );
}
export const LinkBtn = ({ label, onPress, style, color }: { label: string; onPress?: () => any; style?: StyleProp<ViewStyle>; color?: string }) =>
  <Pressable onPress={onPress} hitSlop={10} style={style}><Text style={[T.link, color ? { color } : null]}>{label}</Text></Pressable>;

// Big round choice chips (create screen, pills).
export function OChip({ label, on, onPress, style, center }: { label: string; on?: boolean; onPress?: () => any; style?: StyleProp<ViewStyle>; center?: boolean }) {
  return (
    <Pressable onPress={() => { tap(); onPress?.(); }} style={({ pressed }) => [s.ochip, on && s.ochipOn, pressed && { opacity: 0.8 }, center && { alignItems: 'center', paddingHorizontal: 6 }, style]}>
      <Text numberOfLines={1} style={{ fontFamily: on ? F.semi : F.medium, fontSize: 15, color: on ? C.bg : C.text }}>{label}</Text>
    </Pressable>
  );
}
export const OLab = ({ children, style }: { children: any; style?: StyleProp<TextStyle> }) => <Text style={[{ fontFamily: F.regular, fontSize: 14, color: C.muted, marginTop: 22, marginBottom: 10 }, style]}>{children}</Text>;
export const Row = ({ children, style }: { children: any; style?: StyleProp<ViewStyle> }) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10 }, style]}>{children}</View>;
export const Between = ({ children, style }: { children: any; style?: StyleProp<ViewStyle> }) => <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }, style]}>{children}</View>;
export const Sec = ({ title, right, small }: { title: string; right?: any; small?: boolean }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 30, marginBottom: 12 }}>
    {small ? <H3>{title}</H3> : <H2>{title}</H2>}{typeof right === 'string' ? <Text style={{ fontFamily: F.regular, fontSize: 13, color: C.muted }}>{right}</Text> : right}
  </View>
);

// Small rule chips on challenge cards.
export const Chips = ({ items }: { items: string[] }) => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
    {items.map((x, i) => <View key={i} style={s.chip}><Text style={{ fontFamily: F.regular, fontSize: 12, color: C.chipText }}>{x}</Text></View>)}
  </View>
);
// Logging pills (+10, +25, All, Other) and the dashed rest-day pill.
export function Pills({ items, cols = 4, style }: { items: { label: string; onPress: () => any; pri?: boolean; disabled?: boolean }[]; cols?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flexDirection: 'row', gap: 8 }, style]}>
      {items.map((p, i) => (
        <Pressable key={i} disabled={p.disabled} onPress={() => { tap(); p.onPress(); }} style={({ pressed }) => [s.lpill, { flexBasis: `${100 / cols - 3}%` }, p.pri && { backgroundColor: C.light, borderColor: C.light }, p.disabled && { opacity: 0.45 }, pressed && { opacity: 0.8 }]}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: p.pri ? F.semi : F.medium, fontSize: 16, color: p.pri ? C.bg : C.text }}>{p.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}
export const RPill = ({ label, onPress, disabled, solid, style }: { label: string; onPress?: () => any; disabled?: boolean; solid?: boolean; style?: StyleProp<ViewStyle> }) => (
  <Pressable disabled={disabled} onPress={() => { tap(); onPress?.(); }} style={[s.rpill, solid && { borderStyle: 'solid', paddingHorizontal: 20 }, disabled && { opacity: 0.5 }, style]}>
    <Text style={{ fontFamily: F.regular, fontSize: 14, color: solid ? C.text : C.muted }}>{label}</Text>
  </Pressable>
);
export function Bar({ f, style }: { f: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ height: 6, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.07)', overflow: 'hidden' }, style]}>
      <LinearGradient colors={[C.mid, C.ice]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: '100%', width: `${Math.max(0, Math.min(100, f * 100))}%`, borderRadius: 4 }} />
    </View>
  );
}
export function Stepper({ value, onChange, by }: { value: number; onChange: (n: number) => void; by: number }) {
  return (
    <View style={s.stepr}>
      <Pressable style={s.pm} onPress={() => { tap(); onChange(Math.max(0, (Number(value) || 0) - by)); }}><Text style={{ color: C.ice, fontSize: 22 }}>−</Text></Pressable>
      <TextInput value={String(value ?? '')} onChangeText={t => onChange(Math.max(0, Number(t.replace(/[^0-9.]/g, '')) || 0))} keyboardType="decimal-pad"
        style={{ flex: 1, minWidth: 0, textAlign: 'center', color: C.text, fontFamily: F.num, fontSize: 28 }} />
      <Pressable style={s.pm} onPress={() => { tap(); onChange((Number(value) || 0) + by); }}><Text style={{ color: C.ice, fontSize: 22 }}>+</Text></Pressable>
    </View>
  );
}
export const Input = (p: React.ComponentProps<typeof TextInput>) =>
  <TextInput placeholderTextColor={C.dim} keyboardAppearance="dark" {...p} style={[s.input, p.style]} />;
export const BigInput = (p: React.ComponentProps<typeof TextInput>) =>
  <TextInput placeholderTextColor={C.dim} keyboardAppearance="dark" {...p} style={[s.oinput, p.style]} />;
export function Seg({ items, value, onChange, style }: { items: [string, string][]; value: string; onChange: (k: string) => void; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flexDirection: 'row', alignSelf: 'flex-start', backgroundColor: '#0d171c', borderWidth: 1, borderColor: C.line, borderRadius: 13, padding: 3 }, style]}>
      {items.map(([k, l]) => (
        <Pressable key={k} onPress={() => { tap(); onChange(k); }} style={[{ paddingVertical: 7, paddingHorizontal: 14, borderRadius: 10 }, value === k && { backgroundColor: '#1d2f37' }]}>
          <Text style={{ fontFamily: F.medium, fontSize: 13, color: value === k ? C.text : C.muted }}>{l}</Text>
        </Pressable>
      ))}
    </View>
  );
}

// ---- icons ----
export const Icon = {
  home: (c = '#c9dadf') => <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.8} strokeLinejoin="round"><Path d="M4 10.5 12 4l8 6.5V20H4z" /></Svg>,
  chart: (c = '#c9dadf') => <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={2} strokeLinecap="round"><Path d="M7 18v-5M12 18V7M17 18v-8" /></Svg>,
  cam: (c = C.ice, n = 22) => <Svg width={n} height={n} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.7} strokeLinejoin="round"><Path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z" /><Circle cx={12} cy={13} r={3.5} /></Svg>,
  share: (c = C.bg) => <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round"><Path d="M12 15V4M8 8l4-4 4 4M5 13v7h14v-7" /></Svg>,
  arrow: (c = C.text) => <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={2.4} strokeLinecap="round"><Path d="M7 17 17 7M9 7h8v8" /></Svg>,
};

// ---- header: hand-off logo + BATON CLUB ----
export function Top({ right }: { right?: string }) {
  return (
    <Between style={{ marginTop: 6 }}>
      <Row>
        <Image source={require('../../assets/logo-mark.png')} style={{ width: 34, height: 34, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(172,191,205,0.16)' }} />
        <Text style={{ fontFamily: F.logo, fontSize: 21, letterSpacing: -0.4, color: C.text }}>BATON CLUB</Text>
      </Row>
      {right ? <Text numberOfLines={1} style={{ fontFamily: F.regular, fontSize: 13, color: C.muted, flexShrink: 1 }}>{right}</Text> : null}
    </Between>
  );
}

// A full-height scroll page with the safe-area top padding and room for the floating tab bar.
export const Page = React.forwardRef<any, { children: any; tabbar?: boolean; onRefresh?: () => any }>(function Page({ children, tabbar }, ref) {
  const ins = useSafeAreaInsets();
  return (
    <ScrollView ref={ref} style={{ flex: 1, backgroundColor: C.bg }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingTop: ins.top + 14, paddingHorizontal: 20, paddingBottom: (tabbar ? 100 : 30) + ins.bottom, maxWidth: 520, width: '100%', alignSelf: 'center' }}>
      {children}
    </ScrollView>
  );
});

// ---- toasts and bottom sheets, shared by every screen ----
type SheetFn = (close: () => void) => any;
const UICtx = createContext<{ toast: (m: string) => void; sheet: (fn: SheetFn, onClose?: () => void) => () => void; confirm: (title: string, body: string, ok: string) => Promise<boolean> }>(null as any);
export const useUI = () => useContext(UICtx);

export function UIProvider({ children }: { children: any }) {
  const ins = useSafeAreaInsets();
  const [msg, setMsg] = useState('');
  const op = useRef(new Animated.Value(0)).current;
  const timer = useRef<any>(null);
  const [sheetFn, setSheetFn] = useState<{ fn: SheetFn; onClose?: () => void } | null>(null);
  const [, force] = useState(0);
  const toast = useCallback((m: string) => {
    setMsg(m); clearTimeout(timer.current);
    Animated.timing(op, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    timer.current = setTimeout(() => Animated.timing(op, { toValue: 0, duration: 250, useNativeDriver: true }).start(), 2600);
  }, [op]);
  const close = useCallback(() => { setSheetFn(cur => { cur?.onClose?.(); return null; }); }, []);
  const sheet = useCallback((fn: SheetFn, onClose?: () => void) => { setSheetFn({ fn, onClose }); return close; }, [close]);
  const confirm = useCallback((title: string, body: string, ok: string) => new Promise<boolean>(res => {
    let done = false;
    sheet(c => (
      <View>
        <H3>{title}</H3>
        <Muted style={{ marginTop: 6, lineHeight: 20 }}>{body}</Muted>
        <Cta label={ok} style={{ marginTop: 14 }} onPress={() => { done = true; c(); res(true); }} />
      </View>
    ), () => { if (!done) res(false); });
  }), [sheet]);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <UICtx.Provider value={{ toast, sheet, confirm }}>
      {children}
      <Modal visible={!!sheetFn} transparent animationType="slide" onRequestClose={close} statusBarTranslucent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.55)' }]} onPress={close} />
          <View style={[s.sheet, { paddingBottom: 24 + ins.bottom }]}>
            <View style={s.grab} />
            <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 640 }}>{sheetFn ? <SheetBody fn={sheetFn.fn} close={close} rerender={() => force(x => x + 1)} /> : null}</ScrollView>
          </View>
        </KeyboardAvoidingView>
        {/* toasts also show above an open sheet */}
        <Animated.View pointerEvents="none" style={[s.toast, { bottom: 98 + ins.bottom, opacity: op, transform: [{ translateY: op.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }]}>
          <Text style={{ fontFamily: F.medium, fontSize: 14, color: C.bg, textAlign: 'center' }}>{msg}</Text>
        </Animated.View>
      </Modal>
      <Animated.View pointerEvents="none" style={[s.toast, { bottom: 98 + ins.bottom, opacity: op, transform: [{ translateY: op.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }]}>
        <Text style={{ fontFamily: F.medium, fontSize: 14, color: C.bg, textAlign: 'center' }}>{msg}</Text>
      </Animated.View>
    </UICtx.Provider>
  );
}
function SheetBody({ fn, close }: { fn: SheetFn; close: () => void; rerender: () => void }) { return fn(close); }

const s = StyleSheet.create({
  glass: { overflow: 'hidden', backgroundColor: C.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)' },
  plain: { borderRadius: 20, backgroundColor: C.plain, borderWidth: 1, borderColor: C.line, padding: 16, paddingHorizontal: 18 },
  gico: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)' },
  cta: { width: '100%', height: 54, borderRadius: 17, backgroundColor: C.light, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  lb: { minHeight: 54, borderRadius: 17, backgroundColor: '#111b21', borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  ochip: { paddingVertical: 12, paddingHorizontal: 15, borderRadius: 999, backgroundColor: C.field, borderWidth: 1, borderColor: C.fieldLine },
  ochipOn: { backgroundColor: C.text, borderColor: C.text },
  chip: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  lpill: { flexGrow: 1, paddingVertical: 13, borderRadius: 999, backgroundColor: '#0f1d23', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)', alignItems: 'center' },
  rpill: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(172,191,205,0.35)', alignItems: 'center' },
  stepr: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.field, borderWidth: 1, borderColor: C.fieldLine, borderRadius: 22, padding: 8, paddingHorizontal: 10 },
  pm: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#16252b', alignItems: 'center', justifyContent: 'center' },
  input: { width: '100%', backgroundColor: '#0b1418', borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)', borderRadius: 13, paddingVertical: 13, paddingHorizontal: 14, fontSize: 16, color: C.text, fontFamily: F.regular },
  oinput: { width: '100%', paddingVertical: 16, paddingHorizontal: 18, borderRadius: 20, backgroundColor: C.field, borderWidth: 1, borderColor: C.fieldLine, color: C.text, fontSize: 16, fontFamily: F.regular },
  sheet: { width: '100%', maxWidth: 520, alignSelf: 'center', backgroundColor: C.sheet, borderTopLeftRadius: 26, borderTopRightRadius: 26, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 20, paddingTop: 12 },
  grab: { width: 40, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'center', marginBottom: 16 },
  toast: { position: 'absolute', alignSelf: 'center', maxWidth: '88%', backgroundColor: C.light, paddingVertical: 11, paddingHorizontal: 16, borderRadius: 14, zIndex: 60 },
});
