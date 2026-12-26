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
