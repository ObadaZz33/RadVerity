import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { createWorker } from '../worker/router.js';

const owner = {
  'oai-authenticated-user-id': 'verified-site-id',
  'oai-authenticated-user-email': 'Owner@example.com',
};
const settings = { RADVERITY_OWNER_EMAIL: 'owner@example.com' };
const root = '/api/owner/assessments';
const worker = createWorker({ assets: {} });
const request = (path, headers = {}, env = settings, method = 'GET') =>
  worker.fetch(new Request('https://radverity.com' + path, { headers, method }), env);

test('private page requires Sites sign-in and never embeds assessment data', async () => {
  const anonymous = await request('/owner');
  assert.equal(anonymous.status, 302);
  assert.equal(anonymous.headers.get('location'), '/signin-with-chatgpt?return_to=%2Fowner');
  const other = await request('/owner/', { ...owner, 'oai-authenticated-user-email': 'other@example.com' });
  assert.equal(other.status, 403);
  assert.doesNotMatch(await other.text(), /owner@example.com|owner\.js/);
  const page = await request('/owner', owner);
  assert.equal(page.status, 200);
  assert.match(page.headers.get('cache-control'), /no-store/);
  assert.match(page.headers.get('x-robots-tag'), /noindex/);
  assert.match(await page.text(), /owner\.js/);
});

test('a receipt, partial identity, or another account cannot read or probe the archive', async () => {
  let queries = 0;
  const env = { ...settings, DB: { prepare() { queries++; throw new Error('private'); } } };
  for (const path of [root, root + '/private-id']) {
    for (const headers of [
      {}, { authorization: 'Bearer ' + 'a'.repeat(64) }, { 'oai-authenticated-user-email': 'owner@example.com' },
      { ...owner, 'oai-authenticated-user-email': 'other@example.com' },
    ]) {
      const r = await request(path, headers, env);
      assert.ok([401, 403].includes(r.status));
      assert.match(r.headers.get('cache-control'), /no-store/);
      assert.doesNotMatch(await r.text(), /private|example.com/);
    }
    assert.equal((await request(path, owner, env, 'POST')).status, 405);
  }
  assert.equal(queries, 0);
});

test('single-owner setting is shared with MCP and ambiguous configuration fails closed', async () => {
  for (const env of [{}, { MCP_ADMIN_EMAILS: 'other@example.com,owner@example.com' },
    { RADVERITY_OWNER_EMAIL: 'other@example.com', MCP_ADMIN_EMAILS: 'owner@example.com' }]) {
    assert.equal((await request(root, owner, env)).status, 403);
    const r = await worker.fetch(new Request('https://radverity.com/mcp', {
      method: 'POST', headers: { ...owner, 'content-type': 'application/json' },
      body: JSON.stringify({ id: 1, jsonrpc: '2.0', method: 'tools/call',
        params: { name: 'list_assessments', arguments: { limit: 10, cursor: '' } } }),
    }), env);
    assert.equal(JSON.parse((await r.json()).result.content[0].text).error, 'owner_required');
  }
  assert.equal((await request('/owner', owner, { MCP_ADMIN_EMAILS: 'owner@example.com' })).status, 200);
});

test('owner can page through expired reports, with answers only in the selected record', async () => {
  const sql = new DatabaseSync(':memory:');
  for (const name of readdirSync('drizzle').filter((f) => f.endsWith('.sql')).sort())
    sql.exec(readFileSync('drizzle/' + name, 'utf8'));
  const input = { language: 'ar', idea: { title: 'اختبار' }, answers: [{ answer: 'Private answer' }] };
  const report = { summary: { verdict: 'A specific verdict' } };
  for (let n = 1; n <= 2; n++) {
    sql.prepare(`INSERT INTO report_jobs
      (id, receipt_hash, status, input_json, report_json, created_at, updated_at, expires_at, attempts)
      VALUES (?, ?, 'completed', ?, ?, ?, ?, 100, 0)`).run(
      'job-' + n, 'private-hash-' + n, JSON.stringify(input), JSON.stringify(report), n, n);
  }
  const DB = { prepare(query) { return { bind(...args) {
    const statement = sql.prepare(query);
    return { first: () => statement.get(...args), all: () => ({ results: statement.all(...args) }) };
  } }; } };
  const load = (path) => request(path, owner, { ...settings, DB });
  const list = await load(root + '?limit=1');
  assert.equal(list.status, 200);
  assert.match(list.headers.get('cache-control'), /no-store/);
  const first = await list.json();
  assert.equal(first.total, 2);
  assert.equal(first.items.length, 1);
  assert.equal(first.items[0].jobId, 'job-2');
  assert.doesNotMatch(JSON.stringify(first), /Private answer|specific verdict|private-hash/);
  const second = await (await load(root + '?limit=1&cursor=' + encodeURIComponent(first.nextCursor))).json();
  assert.equal(second.items[0].jobId, 'job-1');
  assert.equal(second.nextCursor, null);
  const result = await (await load(root + '/job-1')).json();
  assert.equal(result.visitorLinkExpired, true);
  assert.deepEqual(result.input, input);
  assert.deepEqual(result.report, report);
  assert.doesNotMatch(JSON.stringify(result), /private-hash/);
  assert.equal((await load(root + '/missing')).status, 404);
  assert.equal((await load(root + '?cursor=invalid')).status, 400);
  assert.equal((await load(root + '?limit=51')).status, 400);
  sql.close();
});
