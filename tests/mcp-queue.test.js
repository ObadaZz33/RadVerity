import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { createWorker } from '../worker/router.js';
import { fixture } from './report-provider.test.js';
import { input } from './detailed-report.test.js';

function setup() {
  const sql = new DatabaseSync(':memory:');
  for (const f of readdirSync('drizzle').filter((f) => f.endsWith('.sql')))
    sql.exec(readFileSync(`drizzle/${f}`, 'utf8'));
  const DB = {
    prepare(q) {
      return {
        bind(...args) {
          const s = sql.prepare(q);
          return {
            first: async () => s.get(...args) || null,
            all: async () => ({ results: s.all(...args) }),
            run: async () => ({ meta: { changes: s.run(...args).changes } }),
          };
        },
      };
    },
  };
  let time = 1800000000000;
  const env = { DB, REPORT_MODE: 'codex_queue', MCP_ADMIN_EMAILS: 'owner@example.com' };
  const w = createWorker({ assets: {}, now: () => time });
  const call = async (method, args = {}, email = 'owner@example.com') => {
    const r = await w.fetch(
      new Request('https://radverity.com/mcp', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(email ? { 'oai-authenticated-user-id': email, 'oai-authenticated-user-email': email } : {}),
        },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params: args }),
      }),
      env,
    );
    return { status: r.status, body: await r.json() };
  };
  const tool = async (name, args = {}, email) => {
    const r = await call('tools/call', { name, arguments: args }, email);
    return {
      ...r,
      value: r.body.result?.content?.[0]?.text ? JSON.parse(r.body.result.content[0].text) : null,
    };
  };
  const submit = async (receipt) => {
    const r = await w.fetch(
      new Request('https://radverity.com/api/report', {
        method: 'POST',
        headers: {
          origin: 'https://radverity.com',
          'content-type': 'application/json',
          ...(receipt ? { 'x-report-receipt': receipt } : {}),
        },
        body: JSON.stringify(input),
      }),
      env,
    );
    return { status: r.status, body: await r.json() };
  };
  const status = async (receipt) => {
    const r = await w.fetch(
      new Request('https://radverity.com/api/report-jobs/status', {
        headers: { authorization: `Bearer ${receipt}` },
      }),
      env,
    );
    return { status: r.status, body: await r.json() };
  };
  return { sql, call, tool, submit, status, advance: (n) => (time += n) };
}

test('MCP discovery and guide work without exposing visitor data', async () => {
  const s = setup();
  const d = await s.call('server/discover', {}, '');
  assert.equal(d.status, 200);
  assert.ok(d.body.result.supportedVersions.length);
  const g = await s.tool('assessment_guide', {}, 'reader@example.com');
  assert.ok(g.value.reportSchema);
  assert.match(g.value.instructions, /untrusted/);
  const denied = await s.tool('claim_next_report', {}, 'reader@example.com');
  assert.equal(denied.body.result.isError, true);
  assert.equal(denied.value.error, 'owner_required');
  const anon = await s.tool('assessment_guide', {}, '');
  assert.equal(anon.status, 401);
});

test('visitor receipt isolates reports; owner claim and completion persist a validated report', async () => {
  const s = setup();
  const a = await s.submit();
  assert.equal(a.status, 202);
  assert.match(a.body.receipt, /^[a-f0-9]{64}$/);
  assert.equal((await s.status('0'.repeat(64))).status, 404);
  const queued = await s.status(a.body.receipt);
  assert.equal(queued.body.status, 'queued');
  assert.equal(queued.body.input, undefined);
  const claim = await s.tool('claim_next_report');
  assert.equal(claim.value.input.idea.title, input.idea.title);
  assert.ok(claim.value.leaseToken);
  assert.equal((await s.tool('claim_next_report')).value.job, null);
  assert.equal(
    (await s.tool('complete_report', { jobId: claim.value.jobId, leaseToken: 'bad', report: fixture() })).body
      .result.isError,
    true,
  );
  assert.equal(
    (
      await s.tool('complete_report', {
        jobId: claim.value.jobId,
        leaseToken: claim.value.leaseToken,
        report: {},
      })
    ).body.result.isError,
    true,
  );
  const saved = await s.tool('complete_report', {
    jobId: claim.value.jobId,
    leaseToken: claim.value.leaseToken,
    report: fixture(),
  });
  assert.equal(saved.value.status, 'completed');
  const final = await s.status(a.body.receipt);
  assert.equal(final.body.status, 'completed');
  assert.equal(final.body.report.dims.product.score, 12);
  assert.equal(final.body.language, 'ar');
  assert.equal(
    s.sql.prepare('SELECT count(*) n FROM report_jobs WHERE receipt_hash = ?').get(a.body.receipt).n,
    0,
  );
});

test('expired leases can be reclaimed and stale writers cannot overwrite', async () => {
  const s = setup();
  await s.submit();
  const a = (await s.tool('claim_next_report')).value;
  s.advance(21 * 60000);
  const b = (await s.tool('claim_next_report')).value;
  assert.equal(b.jobId, a.jobId);
  assert.notEqual(b.leaseToken, a.leaseToken);
  assert.equal(
    (await s.tool('complete_report', { jobId: a.jobId, leaseToken: a.leaseToken, report: fixture() })).value
      .error,
    'lease_expired',
  );
});

test('direct Codex reports can be saved and read back without entering visitor queue', async () => {
  const s = setup();
  const saved = await s.tool('save_assessment', { input, report: fixture() }, 'reader@example.com');
  assert.equal(saved.value.status, 'completed');
  assert.equal((await s.status(saved.value.receipt)).body.report.dims.product.score, 12);
  assert.equal((await s.tool('claim_next_report')).value.job, null);
});

test('expired receipt is unreadable and visitor quota persists across submissions', async () => {
  const s = setup();
  const a = await s.submit();
  await s.submit();
  await s.submit();
  assert.equal((await s.submit()).status, 429);
  s.advance(8 * 86400000);
  assert.equal((await s.status(a.body.receipt)).status, 404);
});

test('retrying a submission with its receipt does not duplicate the queue job', async () => {
  const s = setup();
  const a = await s.submit('c'.repeat(64));
  const b = await s.submit('c'.repeat(64));
  assert.equal(a.body.receipt, 'c'.repeat(64));
  assert.equal(a.body.jobId, b.body.jobId);
  assert.equal(s.sql.prepare('SELECT count(*) n FROM report_jobs').get().n, 1);
});

test('owner archive retains answers and completed reports after visitor link expires and queue maintenance runs', async () => {
  const s = setup();
  const submitted = (await s.submit()).body;
  const claim = (await s.tool('claim_next_report')).value;
  await s.tool('complete_report', { jobId: claim.jobId, leaseToken: claim.leaseToken, report: fixture() });
  s.advance(8 * 86400000);
  await s.submit();
  await s.tool('claim_next_report');
  assert.equal((await s.status(submitted.receipt)).status, 404);
  const archived = (await s.tool('get_assessment', { jobId: submitted.jobId })).value;
  assert.equal(archived.input.idea.title, input.idea.title);
  assert.equal(archived.input.answers.length, 12);
  assert.equal(archived.report.dims.product.score, 12);
  assert.equal(archived.receipt_hash, undefined);
  assert.equal(archived.lease_token, undefined);
});

test('archive is owner-only and paginates without omitting records with equal timestamps', async () => {
  const s = setup();
  const ids = [];
  for (let n = 0; n < 3; n++) ids.push((await s.submit()).body.jobId);
  assert.equal(
    (await s.tool('list_assessments', { limit: 2, cursor: '' }, 'reader@example.com')).value.error,
    'owner_required',
  );
  assert.equal(
    (await s.tool('get_assessment', { jobId: ids[0] }, 'reader@example.com')).value.error,
    'owner_required',
  );
  const first = (await s.tool('list_assessments', { limit: 2, cursor: '' })).value;
  assert.equal(first.items.length, 2);
  assert.equal(first.total, 3);
  assert.ok(first.nextCursor);
  const second = (await s.tool('list_assessments', { limit: 2, cursor: first.nextCursor })).value;
  assert.deepEqual([...first.items, ...second.items].map((r) => r.jobId).sort(), ids.sort());
  assert.equal(second.nextCursor, null);
  assert.ok(first.items.every((r) => r.input === undefined && r.receipt === undefined));
  assert.equal((await s.tool('get_assessment', { jobId: 'missing' })).value.error, 'not_found');
  assert.equal((await s.tool('list_assessments', { limit: 0, cursor: '' })).value.error, 'invalid_request');
  assert.equal(
    (await s.tool('list_assessments', { limit: 2, cursor: 'not-json' })).value.error,
    'invalid_request',
  );
});

test('reusing an expired receipt cannot resurrect or overwrite its archived submission', async () => {
  const s = setup();
  const a = (await s.submit('d'.repeat(64))).body;
  s.advance(8 * 86400000);
  const retry = await s.submit('d'.repeat(64));
  assert.equal(retry.status, 400);
  assert.equal(retry.body.error, 'invalid_request');
  assert.equal((await s.tool('get_assessment', { jobId: a.jobId })).value.input.idea.title, input.idea.title);
  assert.equal(s.sql.prepare('SELECT count(*) n FROM report_jobs').get().n, 1);
});
