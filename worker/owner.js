import { queueStore } from './report-queue.js';

// Only deploy behind Sites dispatch, which supplies verified identity headers.
// A visitor's report receipt never grants access to the owner archive.
export function isOwner(request, env) {
  const configured = (env.RADVERITY_OWNER_EMAIL ?? env.MCP_ADMIN_EMAILS ?? '').trim().toLowerCase();
  const email = request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
  const userId = request.headers.get('oai-authenticated-user-id')?.trim();
  return Boolean(userId && /^[^\s,;@]+@[^\s,;@]+$/.test(configured) && email === configured);
}

const headers = {
  'cache-control': 'private, no-store',
  'x-robots-tag': 'noindex, nofollow',
  'x-content-type-options': 'nosniff',
  'content-security-policy': "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; object-src 'none'",
  'referrer-policy': 'no-referrer',
  'x-frame-options': 'DENY',
  'cross-origin-resource-policy': 'same-origin',
};

const html = (content, status) => new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#081323">
<title>Private archive · RadVerity</title>
<link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/owner.css">
</head><body>${content}</body></html>`, {
  status, headers: { ...headers, 'content-type': 'text/html; charset=utf-8' },
});

const signOut = '/signout-with-chatgpt?return_to=%2F';
const path = '/api/owner/assessments';
export async function handleOwner(request, env, now, json) {
  const url = new URL(request.url);
  const page = url.pathname === '/owner' || url.pathname === '/owner/';
  const error = (error, status) => json({ error }, status, headers);
  if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405, { ...headers, allow: 'GET' });
  if (!request.headers.get('oai-authenticated-user-id') || !request.headers.get('oai-authenticated-user-email')) {
    if (!page) return error('sign_in_required', 401);
    return new Response(null, {
      status: 302, headers: { ...headers, location: '/signin-with-chatgpt?return_to=%2Fowner' },
    });
  }
  if (!isOwner(request, env)) {
    if (!page) return error('owner_required', 403);
    return html(`<main class="notice"><img src="/favicon.svg" width="48" height="48" alt="RadVerity">
      <h1>Private archive</h1><p>Only the site owner can open this page.</p>
      <p dir="rtl" lang="ar">هذه الصفحة متاحة لمالك الموقع فقط.</p>
      <a href="/">RadVerity</a> &nbsp; <a href="${signOut}" target="_top">Sign out · تسجيل الخروج</a></main>`, 403);
  }
  if (page) return html(`<header><div class="wrap">
    <a class="brand" href="/"><img src="/favicon.svg" width="36" height="36" alt="">RadVerity</a>
    <button id="language" type="button">عربي</button>
    <a id="signout" href="${signOut}" target="_top">Sign out</a>
    </div></header>
    <main class="wrap" id="archive"><p role="status">Loading…</p></main>
    <noscript>Enable JavaScript to read the archive. فعّل جافاسكربت لعرض الأرشيف.</noscript>
    <script src="/owner.js" defer></script>`, 200);

  try {
    const store = queueStore(env, now);
    if (url.pathname === path) {
      const limit = Number(url.searchParams.get('limit') ?? 25);
      const cursor = url.searchParams.get('cursor') ?? '';
      return json(await store.list({ limit, cursor }), 200, headers);
    }
    const id = url.pathname.slice(path.length + 1);
    if (url.pathname.startsWith(path + '/') && /^[\w-]{1,64}$/.test(id)) {
      return json(await store.get(id), 200, headers);
    }
    return error('not_found', 404);
  } catch (e) {
    if (e.message === 'invalid_request') return error('invalid_request', 400);
    if (e.message === 'not_found') return error('not_found', 404);
    return error('archive_unavailable', 503);
  }
}
