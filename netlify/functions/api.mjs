import { getStore } from '@netlify/blobs'; import { createHandler } from './handler.mjs';
// Make the store per request: its access token comes from the request's context and expires,
// so reusing one across warm invocations fails with "Token expired".
export default async (req, context) => {
  try { return await createHandler(getStore({ name: 'baton', consistency: 'strong' }))(req, context); }
  catch (e) { console.error(e); return new Response(JSON.stringify({ error: 'Something went wrong' }), { status: 500, headers: { 'content-type': 'application/json' } }); }
};
// At most 300 calls a minute from one address (the app itself makes about 8, plus photos); beyond that Netlify answers 429.
export const config = { path: '/api/*', rateLimit: { action: 'rate_limit', aggregateBy: ['ip', 'domain'], windowSize: 60, windowLimit: 300 } };
