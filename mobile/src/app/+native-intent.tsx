// Links from the website (https://baton-club.netlify.app/g/<id>#me=<member>.<token>) carry the personal
// sign-in after a "#". The router drops that part, so turn it into ?me= before routing.
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    const m = path.match(/\/g\/([\w-]+)(?:[^#]*)#me=([\w-]+\.[\w-]+)/);
    if (m) return `/g/${m[1]}?me=${m[2]}`;
    const g = path.match(/\/g\/([\w-]+)/);
    if (g) return `/g/${g[1]}`;
    return path;
  } catch { return '/'; }
}
