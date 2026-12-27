import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

test('queued client polls to completion and resumes receipt without creating a second request', async () => {
  const storage = new Map();
  let posts = 0,
    gets = 0;
  const context = {
    window: {},
    crypto,
    TextEncoder,
    AbortController,
    DOMException,
    Date,
    JSON,
    setTimeout: (f) => setTimeout(f, 0),
    clearTimeout,
    localStorage: {
      getItem: (k) => storage.get(k) || null,
      setItem: (k, v) => storage.set(k, v),
      removeItem: (k) => storage.delete(k),
    },
    fetch: async (url, options) => {
      if (options.method === 'POST') {
        posts++;
        return Response.json(
          {
            receipt: 'a'.repeat(64),
            status: 'queued',
            expiresAt: new Date(Date.now() + 60000).toISOString(),
          },
          { status: 202 },
        );
      }
      gets++;
      assert.equal(options.headers.authorization, `Bearer ${'a'.repeat(64)}`);
      return Response.json(
        gets === 1 ? { status: 'queued' } : { status: 'completed', report: { summary: { verdict: 'Done' } } },
      );
    },
  };
  vm.runInNewContext(readFileSync('public-site/queue-client.js', 'utf8'), context);
  const states = [];
  const a = await context.window.RadverityQueue.request({ idea: 'a' }, { onStatus: (s) => states.push(s) });
  assert.equal(a.report.summary.verdict, 'Done');
  const b = await context.window.RadverityQueue.request({ idea: 'a' });
  assert.equal(b.report.summary.verdict, 'Done');
  assert.equal(posts, 1);
  assert.ok(states.includes('queued'));
});

test('failed job is not treated as a successful report', async () => {
  const context = {
    window: {},
    AbortController,
    DOMException,
    setTimeout,
    clearTimeout,
    fetch: async () => Response.json({ status: 'failed' }),
  };
  vm.runInNewContext(readFileSync('public-site/queue-client.js', 'utf8'), context);
  await assert.rejects(context.window.RadverityQueue.poll('a'.repeat(64)), /report_failed/);
});

test('retry after terminal failure creates a fresh request', async () => {
  const storage = new Map();
  let posts = 0,
    failed = true;
  const context = {
    window: {},
    crypto,
    TextEncoder,
    AbortController,
    DOMException,
    Date,
    JSON,
    setTimeout,
    clearTimeout,
    localStorage: {
      getItem: (k) => storage.get(k) || null,
      setItem: (k, v) => storage.set(k, v),
      removeItem: (k) => storage.delete(k),
    },
    fetch: async (url, o) => {
      if (o.method === 'POST') {
        posts++;
        return Response.json(
          { receipt: 'a'.repeat(64), expiresAt: new Date(Date.now() + 60000).toISOString() },
          { status: 202 },
        );
      }
      return Response.json(
        failed ? { status: 'failed' } : { status: 'completed', report: { summary: { verdict: 'done' } } },
      );
    },
  };
  vm.runInNewContext(readFileSync('public-site/queue-client.js', 'utf8'), context);
  await assert.rejects(context.window.RadverityQueue.request({ idea: 'b' }), /report_failed/);
  failed = false;
  await context.window.RadverityQueue.request({ idea: 'b' });
  assert.equal(posts, 2);
});

function queuedClient(fetch) {
  const delays = [];
  const context = {
    window: {}, crypto, TextEncoder, AbortController, DOMException, fetch, clearTimeout,
    setTimeout: (fn, ms) => {
      delays.push(ms);
      return setTimeout(fn, 0);
    },
  };
  vm.runInNewContext(readFileSync('public-site/queue-client.js', 'utf8'), context);
  return { client: context.window.RadverityQueue, delays };
}

test('temporary status outages recover automatically using the original private receipt', async () => {
  const receipt = 'b'.repeat(64);
  let checks = 0;
  const { client, delays } = queuedClient(async (url, options) => {
    assert.equal(url, '/api/report-jobs/status');
    assert.equal(options.headers.authorization, 'Bearer ' + receipt);
    assert.equal(options.cache, 'no-store');
    checks++;
    if (checks === 1) return Response.json({ status: 'processing' });
    if (checks === 2) throw new TypeError('offline');
    if (checks === 3) return new Response('Gateway unavailable', { status: 503 });
    return Response.json({ status: 'completed', report: { summary: { verdict: 'Done' } } });
  });
  const result = await client.poll(receipt);
  assert.equal(result.report.summary.verdict, 'Done');
  assert.equal(checks, 4);
  assert.ok(delays[0] <= 3000, 'a short report should be visible within three seconds of completion');
  assert.ok(delays.at(-1) > delays[0], 'back off during an outage');
});

test('terminal job failures show a safe reason and never replay a failed receipt', async () => {
  for (const [reason, expected] of [
    ['daily_limit', 'daily_limit'],
    ['provider_busy', 'provider_busy'],
    ['incomplete_report', 'incomplete_report'],
    ['untrusted vendor details', 'report_failed'],
  ]) {
    const receipts = [];
    const { client } = queuedClient(async (_url, options) => {
      if (options.method === 'POST') {
        const receipt = options.headers['x-report-receipt'];
        receipts.push(receipt);
        return Response.json(
          { receipt, status: 'processing', expiresAt: new Date(Date.now() + 60000).toISOString() },
          { status: 202 },
        );
      }
      return Response.json({ status: 'failed', error: reason });
    });
    const payload = { idea: 'same submission' };
    await assert.rejects(client.request(payload), { message: expected });
    assert.equal(await client.hasPending(payload), false);
    await assert.rejects(client.request(payload), { message: expected });
    assert.equal(new Set(receipts).size, 2);
  }
});

test('stopping the wait does not cancel the report or submit another job when resumed', async () => {
  let posts = 0, checks = 0;
  const { client } = queuedClient(async (_url, options) => {
    if (options.method === 'POST') {
      posts++;
      return Response.json(
        { receipt: 'c'.repeat(64), status: 'processing', expiresAt: new Date(Date.now() + 60000).toISOString() },
        { status: 202 },
      );
    }
    return Response.json({ status: ++checks === 1 ? 'processing' : 'completed' });
  });
  const controller = new AbortController();
  const payload = { idea: 'resume' };
  await assert.rejects(client.request(payload, {
    signal: controller.signal,
    onStatus: status => { if (checks && status === 'processing') controller.abort(); },
  }), { name: 'AbortError' });
  assert.equal(await client.hasPending(payload), true);
  assert.equal((await client.request(payload)).status, 'completed');
  assert.equal(posts, 1);
});

test('a lost submission response resumes the matching job without another POST', async () => {
  let receipt, posts = 0;
  const { client } = queuedClient(async (_url, options) => {
    if (options.method === 'POST') {
      posts++;
      receipt = options.headers['x-report-receipt'];
      throw new TypeError('lost response');
    }
    assert.equal(options.headers.authorization, 'Bearer ' + receipt);
    return Response.json({ status: 'completed', report: { summary: { verdict: 'recovered' } } });
  });
  const payload = { idea: 'connection interrupted' };
  await assert.rejects(client.request(payload));
  const resumed = await client.request(payload);
  assert.equal(resumed.report.summary.verdict, 'recovered');
  assert.equal(posts, 1);
});

test('retry after a lost submission that never arrived reuses its idempotency receipt', async () => {
  const receipts = [];
  const { client } = queuedClient(async (_url, options) => {
    if (options.method === 'POST') {
      receipts.push(options.headers['x-report-receipt']);
      if (receipts.length === 1) throw new TypeError('could not connect');
      return Response.json({
        receipt: receipts[1], expiresAt: new Date(Date.now() + 60000).toISOString()
      }, { status: 202 });
    }
    if (receipts.length === 1) return Response.json({ error: 'not_found' }, { status: 404 });
    return Response.json({ status: 'completed' });
  });
  const payload = { idea: 'never received' };
  await assert.rejects(client.request(payload));
  assert.equal((await client.request(payload)).status, 'completed');
  assert.equal(receipts.length, 2);
  assert.equal(receipts[0], receipts[1]);
});
