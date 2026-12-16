// The app talks to the same backend as the website, so both always show the same data.
export const SITE = (process.env.EXPO_PUBLIC_SITE || 'https://baton-club.netlify.app').replace(/\/$/, '');

export async function api(path: string, body?: object): Promise<any> {
  const res = await fetch(`${SITE}/api/${path}`, body
    ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }
    : { headers: { 'cache-control': 'no-store' } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}

export const photoUrl = (gid: string, pid: string) => `${SITE}/api/groups/${gid}/photo/${pid}`;
export const inviteUrl = (gid: string) => `${SITE}/g/${gid}`;

// Pull a group id (and maybe a personal sign-in) out of anything a friend pasted:
// https://baton-club.netlify.app/g/abc123, .../g/abc123#me=<id>.<token>, batonclub://g/abc123 or a bare id.
export function parseLink(text: string): { gid: string; me?: { memberId: string; token: string } } | null {
  const s = String(text || '').trim();
  const m = s.match(/\/g\/([\w-]+)/) || s.match(/^([\w-]{6,20})$/);
  if (!m) return null;
  const h = s.match(/#me=([\w-]+)\.([\w-]+)/);
  return { gid: m[1], me: h ? { memberId: h[1], token: h[2] } : undefined };
}
