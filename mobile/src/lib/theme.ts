// Baton Club's look: near-black with a slight teal tint, steel blues, glass tiles.
// Same colours as public/style.css on the website.
export const C = {
  bg: '#05090c',
  card: '#0c1a22',
  line: 'rgba(255,255,255,0.08)',
  text: '#e6eff2',
  muted: '#93aab2',
  dim: '#6f8891',
  steel: '#59a6a7',
  ice: '#acc6cd',
  deep: '#0f6977',
  mid: '#217c96',
  light: '#dfeaee',
  warn: '#d7a59a',
  tag: '#c4d7dc',
  chipText: '#c9dadf',
  field: '#0e191e',
  fieldLine: '#1c2d33',
  plain: '#0a1318',
  sheet: '#0b1418',
};

// Archivo at a wide width for headings and numbers, Inter for everything else.
export const F = {
  logo: 'ArchivoWide-Black',
  head: 'ArchivoWide-ExtraBold',
  num: 'ArchivoWide-Bold',
  regular: 'Inter-Regular',
  medium: 'Inter-Medium',
  semi: 'Inter-SemiBold',
  bold: 'Inter-Bold',
};

export const FONTS = {
  [F.logo]: require('../../assets/fonts/ArchivoWide-Black.ttf'),
  [F.head]: require('../../assets/fonts/ArchivoWide-ExtraBold.ttf'),
  [F.num]: require('../../assets/fonts/ArchivoWide-Bold.ttf'),
  [F.regular]: require('../../assets/fonts/Inter-Regular.ttf'),
  [F.medium]: require('../../assets/fonts/Inter-Medium.ttf'),
  [F.semi]: require('../../assets/fonts/Inter-SemiBold.ttf'),
  [F.bold]: require('../../assets/fonts/Inter-Bold.ttf'),
};

export const T = {
  h1: { fontFamily: F.head, fontSize: 34, lineHeight: 36, letterSpacing: -0.8, color: C.text },
  h2: { fontFamily: F.head, fontSize: 26, lineHeight: 29, letterSpacing: -0.5, color: C.text },
  h3: { fontFamily: F.num, fontSize: 19, letterSpacing: -0.3, color: C.text },
  num: { fontFamily: F.num, letterSpacing: -0.4, color: C.text, fontVariant: ['tabular-nums'] as any },
  tag: { fontFamily: F.semi, fontSize: 12.5, color: C.tag },
  body: { fontFamily: F.regular, fontSize: 15, color: C.text },
  muted: { fontFamily: F.regular, fontSize: 13.5, color: C.muted },
  sub: { fontFamily: F.regular, fontSize: 12.5, color: C.muted, marginTop: 2 },
  nm: { fontFamily: F.medium, fontSize: 15.5, color: C.text },
  link: { fontFamily: F.medium, fontSize: 13.5, color: C.ice },
};
