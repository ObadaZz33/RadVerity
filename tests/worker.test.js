import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorker } from '../worker/router.js';

const assets = {
  '/index.html': {
    body: '<!doctype html><title>Asturlab</title><div id="root"></div>',
    contentType: 'text/html; charset=utf-8',
  },
  '/assets/app.js': { body: 'console.log("asturlab")', contentType: 'text/javascript; charset=utf-8' },
};

const validPayload = {
  language: 'en',
  idea: { title: 'Idea', description: 'A complete description.', industry: 'Logistics' },
  selfScores: { product: 40, process: 50, position: 60, paradigm: 30 },
  answers: Array.from({ length: 12 }, (_, index) => ({
    dimension: ['product', 'process', 'position', 'paradigm'][Math.floor(index / 3)],
    question: `Q${index}`,
    answer: `A${index}`,
  })),
  feasibility: { build: 50, adoptionRisk: 50 },
};

const successfulReview = {
  configuredProviders: ['openai', 'claude'],
  providers: { openai: { ok: true }, claude: { ok: true } },
  consensus: { summary: 'Consensus', dims: {} },
};

const request = (path = '/api/market-review', init = {}) =>
  new Request(`https://asturlab.example${path}`, {
    ...init,
    headers: { origin: 'https://asturlab.example', ...(init.headers || {}) },
  });

test('serves embedded application assets and SPA routes', async () => {
  const worker = createWorker({ assets, runReview: async () => successfulReview });

  const root = await worker.fetch(request('/', { method: 'GET' }), {});
  const route = await worker.fetch(
    request('/saved-ideas', { method: 'GET', headers: { accept: 'text/html' } }),
    {},
  );
  const script = await worker.fetch(request('/assets/app.js', { method: 'GET' }), {});

  assert.equal(root.status, 200);
  assert.match(await root.text(), /Asturlab/);
  assert.match(await route.text(), /id="root"/);
  assert.equal(script.headers.get('cache-control'), 'public, max-age=31536000, immutable');
  assert.equal(script.headers.get('x-content-type-options'), 'nosniff');
});

test('reports hosted analysis availability without exposing credentials', async () => {
  const worker = createWorker({ assets, runReview: async () => successfulReview });
  const response = await worker.fetch(request('/api/market-review/status', { method: 'GET' }), {
    OPENAI_API_KEY: 'private-value',
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const body = await response.json();
  assert.deepEqual(body.configuredProviders, ['openai']);
  assert.ok(!JSON.stringify(body).includes('private-value'));
});

test('unknown pages return a real 404 instead of duplicating the homepage', async () => {
  const worker = createWorker({ assets, runReview: async () => successfulReview });
  const response = await worker.fetch(request('/page-that-does-not-exist'));
  assert.equal(response.status, 404);
  assert.equal(response.headers.get('x-robots-tag'), 'noindex');
});

test('index.html redirects to the canonical homepage and keeps its query', async () => {
  const worker = createWorker({ assets, runReview: async () => successfulReview });
  const response = await worker.fetch(request('/index.html?lang=ar'));
  assert.equal(response.status, 308);
  assert.equal(response.headers.get('location'), 'https://asturlab.example/?lang=ar');
});

test('accepts only same-origin POST requests for market review', async () => {
  let calls = 0;
  const worker = createWorker({
    assets,
    runReview: async () => {
      calls += 1;
      return successfulReview;
    },
  });

  const wrongMethod = await worker.fetch(request('/api/market-review', { method: 'GET' }), {});
  const foreign = await worker.fetch(
    request('/api/market-review', {
      method: 'POST',
      headers: { origin: 'https://evil.example', 'content-type': 'application/json' },
      body: JSON.stringify(validPayload),
    }),
    {},
  );

  assert.equal(wrongMethod.status, 405);
  assert.equal(foreign.status, 403);
  assert.equal(calls, 0);
});

test('rejects oversized and malformed market-review requests', async () => {
  const worker = createWorker({ assets, runReview: async () => successfulReview });
  const oversized = await worker.fetch(
    request('/api/market-review', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'content-length': '20000' },
      body: JSON.stringify(validPayload),
    }),
    {},
  );
  const malformed = await worker.fetch(
    request('/api/market-review', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{bad json',
    }),
    {},
  );

  assert.equal(oversized.status, 413);
  assert.equal(malformed.status, 400);
});

test('cancels an oversized streamed body before buffering it all', async () => {
  let pulls = 0;
  let cancelled = false;
  const body = new ReadableStream({
    pull(controller) {
      pulls += 1;
      if (pulls > 100) controller.close();
      else controller.enqueue(new Uint8Array(1024));
    },
    cancel() {
      cancelled = true;
    },
  });
  const worker = createWorker({ assets, runReview: async () => successfulReview });
  const response = await worker.fetch(
    new Request('https://asturlab.example/api/market-review', {
      method: 'POST',
      headers: { origin: 'https://asturlab.example', 'content-type': 'application/json' },
      body,
      duplex: 'half',
    }),
    {},
  );

  assert.equal(response.status, 413);
  assert.equal(cancelled, true);
  assert.ok(pulls < 100);
});

test('returns no-store JSON for successful and unconfigured reviews', async () => {
  const successWorker = createWorker({ assets, runReview: async () => successfulReview });
  const unavailableWorker = createWorker({
    assets,
    runReview: async () => ({ configuredProviders: [], providers: {}, consensus: null }),
  });
  const init = {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(validPayload),
  };

  const success = await successWorker.fetch(request('/api/market-review', init), {});
  const unavailable = await unavailableWorker.fetch(request('/api/market-review', init), {});

  assert.equal(success.status, 200);
  assert.equal(success.headers.get('cache-control'), 'no-store');
  assert.equal((await success.json()).consensus.summary, 'Consensus');
  assert.equal(unavailable.status, 503);
  assert.equal((await unavailable.json()).error, 'providers_not_configured');
});

test('limits repeated reviews per visitor', async () => {
  let now = 1_000_000;
  const worker = createWorker({ assets, runReview: async () => successfulReview, now: () => now });
  const init = {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.10' },
    body: JSON.stringify(validPayload),
  };

  for (let index = 0; index < 5; index += 1) {
    const response = await worker.fetch(request('/api/market-review', init), {});
    assert.equal(response.status, 200);
  }
  const limited = await worker.fetch(request('/api/market-review', init), {});
  assert.equal(limited.status, 429);
  now += 10 * 60 * 1000 + 1;
  const recovered = await worker.fetch(request('/api/market-review', init), {});
  assert.equal(recovered.status, 200);
});

test('fails closed when paid providers have no shared rate limiter', async () => {
  let calls = 0;
  const worker = createWorker({
    assets,
    runReview: async () => {
      calls += 1;
      return successfulReview;
    },
  });
  const response = await worker.fetch(
    request('/api/market-review', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(validPayload),
    }),
    { OPENAI_API_KEY: 'configured' },
  );

  assert.equal(response.status, 503);
  assert.equal((await response.json()).error, 'rate_limiter_not_configured');
  assert.equal(calls, 0);
});

test('uses the shared database limiter before a paid provider call', async () => {
  let count = 0;
  const DB = {
    prepare() {
      return {
        bind() {
          return {
            async first() {
              count += 1;
              return { count, expires_at: Date.now() + 60_000 };
            },
          };
        },
      };
    },
  };
  const worker = createWorker({ assets, runReview: async () => successfulReview });
  const init = {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(validPayload),
  };

  for (let index = 0; index < 5; index += 1) {
    assert.equal(
      (await worker.fetch(request('/api/market-review', init), { DB, OPENAI_API_KEY: 'configured' })).status,
      200,
    );
  }
  const limited = await worker.fetch(request('/api/market-review', init), {
    DB,
    OPENAI_API_KEY: 'configured',
  });
  assert.equal(limited.status, 429);
});
