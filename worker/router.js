import { validateReportInput } from './report.js';
import { handleMcp } from './mcp.js';
import { handleOwner } from './owner.js';
import { cloudflarePayload, runCloudflareReport } from './cloudflare-report.js';
import { queueStore, reportStatus } from './report-queue.js';
const API_PATH = '/api/market-review';
const STATUS_PATH = '/api/market-review/status';
const REQUEST_LIMIT = 16 * 1024;
const RATE_WINDOW = 10 * 60 * 1000;
const RATE_MAX = 5;
const RATE_LIMIT_SQL = `INSERT INTO market_review_rate_limits (bucket, request_count, expires_at)
VALUES (?1, 1, ?2)
ON CONFLICT(bucket) DO UPDATE SET request_count = request_count + 1
RETURNING request_count AS count, expires_at`;

const securityHeaders = {
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'SAMEORIGIN',
};

const jsonResponse = (value, status = 200, extraHeaders = {}) =>
  new Response(JSON.stringify(value), {
    status,
    headers: {
      ...securityHeaders,
      'cache-control': 'no-store',
      'content-type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  });

function decodeAsset(asset) {
  if (typeof asset.body === 'string') return asset.body;
  const binary = atob(asset.base64 || '');
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function createWorker({ assets, runReview, runReport, runCloudflare = runCloudflareReport, now = () => Date.now() }) {
  const visitors = new Map();

  const allowRequest = async (request, env) => {
    const key = request.headers.get('cf-connecting-ip') || 'local';
    const hasPaidProvider = Boolean(env.OPENAI_API_KEY || env.ANTHROPIC_API_KEY);
    if (hasPaidProvider) {
      if (!env.DB?.prepare) return { allowed: false, error: 'rate_limiter_not_configured' };
      const bucket = `market-review:${key}:${Math.floor(now() / RATE_WINDOW)}`;
      try {
        const record = await env.DB.prepare(RATE_LIMIT_SQL)
          .bind(bucket, now() + RATE_WINDOW)
          .first();
        return { allowed: Number(record?.count) <= RATE_MAX, error: 'rate_limited' };
      } catch {
        return { allowed: false, error: 'rate_limiter_unavailable' };
      }
    }
    const cutoff = now() - RATE_WINDOW;
    const recent = (visitors.get(key) || []).filter((timestamp) => timestamp > cutoff);
    if (recent.length >= RATE_MAX) return { allowed: false, error: 'rate_limited' };
    recent.push(now());
    visitors.set(key, recent);
    if (visitors.size > 2000) {
      for (const [visitor, timestamps] of visitors) {
        if (!timestamps.some((timestamp) => timestamp > cutoff)) visitors.delete(visitor);
      }
    }
    return { allowed: true };
  };

  const readBoundedText = async (request) => {
    if (!request.body) return { text: '' };
    const reader = request.body.getReader();
    const decoder = new TextDecoder();
    let bytes = 0;
    let text = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > REQUEST_LIMIT) {
        await reader.cancel('request_too_large');
        return { tooLarge: true };
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    return { text };
  };

  const serveAsset = (request, url) => {
    let path = url.pathname;
    if (path === '/index.html')
      return new Response(null, {
        status: 308,
        headers: { ...securityHeaders, location: `${url.origin}/${url.search}` },
      });
    let asset = assets[path];
    if (!asset && ['/', '/saved-ideas'].includes(path)) {
      path = '/index.html';
      asset = assets[path];
    }
    if (!asset || path === '/404.html') {
      const errorPage = assets['/404.html'];
      return new Response(
        request.method === 'HEAD' ? null : errorPage ? decodeAsset(errorPage) : 'Not found',
        {
          status: 404,
          headers: {
            ...securityHeaders,
            'x-robots-tag': 'noindex',
            'content-type': errorPage ? 'text/html; charset=utf-8' : 'text/plain; charset=utf-8',
          },
        },
      );
    }
    const immutable = path.startsWith('/assets/');
    const headers = {
      ...securityHeaders,
      'cache-control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
      'content-type': asset.contentType || 'application/octet-stream',
      ...(url.pathname === '/saved-ideas' ? { 'x-robots-tag': 'noindex, follow' } : {}),
    };
    return new Response(request.method === 'HEAD' ? null : decodeAsset(asset), { status: 200, headers });
  };

  const marketReview = async (request, env, url) => {
    if (request.method !== 'POST') {
      return jsonResponse({ error: 'method_not_allowed' }, 405, { allow: 'POST' });
    }
    if (request.headers.get('origin') !== url.origin) {
      return jsonResponse({ error: 'same_origin_required' }, 403);
    }
    const declaredLength = Number(request.headers.get('content-length') || 0);
    if (declaredLength > REQUEST_LIMIT) return jsonResponse({ error: 'request_too_large' }, 413);
    const body = await readBoundedText(request);
    if (body.tooLarge) return jsonResponse({ error: 'request_too_large' }, 413);
    let input;
    try {
      input = JSON.parse(body.text);
    } catch {
      return jsonResponse({ error: 'invalid_json' }, 400);
    }

    const rate = await allowRequest(request, env);
    if (!rate.allowed) {
      const status = rate.error === 'rate_limited' ? 429 : 503;
      return jsonResponse({ error: rate.error }, status, status === 429 ? { 'retry-after': '600' } : {});
    }

    try {
      const result = await runReview(input, env);
      if (!result.configuredProviders?.length) {
        return jsonResponse({ ...result, error: 'providers_not_configured' }, 503);
      }
      if (!result.consensus) return jsonResponse({ ...result, error: 'review_unavailable' }, 502);
      return jsonResponse(result);
    } catch (error) {
      return jsonResponse(
        { error: 'invalid_request', message: String(error?.message || 'Invalid request').slice(0, 240) },
        400,
      );
    }
  };

  const detailedReport = async (request, env, url, ctx) => {
    if (request.method !== 'POST')
      return jsonResponse({ error: 'method_not_allowed' }, 405, { allow: 'POST' });
    if (request.headers.get('origin') !== url.origin)
      return jsonResponse({ error: 'same_origin_required' }, 403);
    if (!(request.headers.get('content-type') || '').startsWith('application/json'))
      return jsonResponse({ error: 'invalid_request' }, 400);
    if (Number(request.headers.get('content-length') || 0) > REQUEST_LIMIT)
      return jsonResponse({ error: 'request_too_large' }, 413);
    const body = await readBoundedText(request);
    if (body.tooLarge) return jsonResponse({ error: 'request_too_large' }, 413);
    let input;
    try {
      input = validateReportInput(JSON.parse(body.text));
    } catch {
      return jsonResponse({ error: 'invalid_request' }, 400);
    }
    if (env.REPORT_MODE === 'codex_queue' || env.REPORT_MODE === 'cloudflare') {
      try {
        const cloud = env.REPORT_MODE === 'cloudflare';
        if (cloud) {
          if (!env.RADVERITY_AI_SECRET || !env.RADVERITY_AI_URL?.startsWith('https://'))
            return jsonResponse({error:'report_not_configured'},503);
          // The input is valid, but the combined UTF-8 prompt can still be
          // oversized, particularly with a long Arabic description.
          try {
            cloudflarePayload(input);
          } catch (error) {
            if (error.message === 'invalid_request')
              return jsonResponse({ error: 'request_too_large' }, 413);
            throw error;
          }
        }
        const store = queueStore(env, now);
        const ticket = await store.create(input, {
          ip: request.headers.get('cf-connecting-ip'),
          receipt: request.headers.get('x-report-receipt'),
        });
        if (cloud && ['queued','processing'].includes(ticket.status)) {
          // Keep the request open during inference. waitUntil alone has a short
          // post-response window. A lost connection can resume with its receipt.
          const work = store.status(ticket.receipt, runCloudflare);
          ctx?.waitUntil?.(work.then(() => {}, () => {}));
          ticket.status = (await work).status;
        }
        return jsonResponse(ticket, 202);
      } catch (e) {
        const code = ['rate_limited', 'daily_limit', 'invalid_request'].includes(e.message)
          ? e.message
          : 'report_unavailable';
        return jsonResponse(
          { error: code },
          code === 'invalid_request' ? 400 : code === 'report_unavailable' ? 503 : 429,
        );
      }
    }
    if (!env.OPENAI_API_KEY) return jsonResponse({ error: 'report_not_configured' }, 503);
    if (!env.DB?.prepare || !runReport) return jsonResponse({ error: 'report_unavailable' }, 503);
    try {
      const ip = request.headers.get('cf-connecting-ip') || 'local';
      const digest = await crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode(`${Math.floor(now() / 86400000)}:${ip}`),
      );
      const anonymous = Array.from(new Uint8Array(digest), (v) => v.toString(16).padStart(2, '0')).join('');
      const local = await env.DB.prepare(RATE_LIMIT_SQL)
        .bind(`report:${anonymous}:${Math.floor(now() / RATE_WINDOW)}`, now() + RATE_WINDOW)
        .first();
      if (Number(local?.count) > 3)
        return jsonResponse({ error: 'rate_limited' }, 429, { 'retry-after': '600' });
      const global = await env.DB.prepare(RATE_LIMIT_SQL)
        .bind(`report:global:${Math.floor(now() / 86400000)}`, now() + 86400000)
        .first();
      if (Number(global?.count) > 50)
        return jsonResponse({ error: 'daily_limit' }, 429, {
          'retry-after': String(Math.ceil((86400000 - (now() % 86400000)) / 1000)),
        });
      if (!Number.isFinite(Number(local?.count)) || !Number.isFinite(Number(global?.count)))
        return jsonResponse({ error: 'report_unavailable' }, 503);
      if (ctx?.waitUntil)
        ctx.waitUntil(
          env.DB.prepare('DELETE FROM market_review_rate_limits WHERE expires_at < ?1')
            .bind(now() - 86400000)
            .run()
            .catch(() => {}),
        );
    } catch {
      return jsonResponse({ error: 'report_unavailable' }, 503);
    }
    try {
      return jsonResponse(await runReport(input, env));
    } catch (error) {
      const known = ['invalid_request', 'incomplete_report', 'provider_busy', 'report_not_configured'];
      const code = known.includes(error?.message) ? error.message : 'report_unavailable';
      return jsonResponse(
        { error: code },
        code === 'invalid_request' ? 400 : code === 'report_not_configured' ? 503 : 502,
      );
    }
  };

  return {
    async fetch(request, env = {}, ctx) {
      void ctx;
      const url = new URL(request.url);
      if (url.pathname === '/owner' || url.pathname === '/owner/' || url.pathname.startsWith('/api/owner/'))
        return handleOwner(request, env, now, jsonResponse);
      if (url.pathname === '/mcp') return handleMcp(request, env, now, jsonResponse);
      const cloud = env.REPORT_MODE === 'cloudflare';
      if (url.pathname === '/api/report-jobs/status')
        return reportStatus(request, env, now, jsonResponse, cloud ? runCloudflare : undefined);
      if (url.pathname === '/api/report') return detailedReport(request, env, url, ctx);
      if (url.pathname === STATUS_PATH) {
        if (request.method !== 'GET')
          return jsonResponse({ error: 'method_not_allowed' }, 405, { allow: 'GET' });
        return jsonResponse({
          configuredProviders: cloud ? [] : [
            ...(env.OPENAI_API_KEY ? ['openai'] : []),
            ...(env.ANTHROPIC_API_KEY ? ['claude'] : []),
          ],
        });
      }
      if (url.pathname === API_PATH)
        return cloud ? jsonResponse({error:'not_found'},404) : marketReview(request, env, url);
      if (!['GET', 'HEAD'].includes(request.method)) {
        return new Response('Method not allowed', {
          status: 405,
          headers: { ...securityHeaders, allow: 'GET, HEAD' },
        });
      }
      return serveAsset(request, url);
    },
  };
}

export { createWorker };
