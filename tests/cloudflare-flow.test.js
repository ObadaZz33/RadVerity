import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { createWorker } from '../worker/router.js';
import { queueStore } from '../worker/report-queue.js';
import { cases } from '../examples/analysis-cases.js';

const input = cases[0].input;
const report = JSON.parse(readFileSync('examples/cup-loop.json')).report;
const origin = 'https://radverity.com';
function setup(generate) {
  const db = new DatabaseSync(':memory:');
  for (const file of readdirSync('drizzle').filter(x => x.endsWith('.sql')).sort())
    db.exec(readFileSync('drizzle/' + file, 'utf8'));
  const env = {
    DB: {prepare: q => ({bind: (...args) => ({
      first: async () => db.prepare(q).get(...args), run: async () => db.prepare(q).run(...args),
    })})},
    REPORT_MODE:'cloudflare', OPENAI_API_KEY:'unused', RADVERITY_AI_SECRET:'private',
    RADVERITY_AI_URL:'https://worker.invalid/analyze', RADVERITY_OWNER_EMAIL:'owner@example.com',
  };
  let time = 1800000000000;
  const now = () => time;
  const w = createWorker({assets:{}, now, runCloudflare:generate, runReport:async()=>assert.fail('paid fallback')});
  const send = (path,init) => w.fetch(new Request(origin+path,init),env);
  const submit = (receipt='a'.repeat(64), payload=input) => send('/api/report',{
    method:'POST', headers:{ origin, 'content-type':'application/json','x-report-receipt':receipt },
    body:JSON.stringify(payload),
  });
  const status = async receipt => (await send('/api/report-jobs/status',{headers:{authorization:'Bearer '+receipt}})).json();
  return {submit,status,send,db,env,store:queueStore(env,now),advance:n=>time+=n};
}

test('Finish saves one assessment with its report and isolates the visitor from the archive', async () => {
  let calls=0;
  const s=setup(async value=>{ calls++; assert.equal(value.idea.title,input.idea.title); return {report,neurons:257.6}; });
  const a=await s.submit();
  assert.equal(a.status,202);
  const ticket=await a.json();
  assert.equal(ticket.status,'completed');
  assert.equal((await s.submit()).status,202);
  assert.equal(calls,1);
  assert.equal((await s.submit(ticket.receipt,cases[1].input)).status,400);
  const result=await s.status(ticket.receipt);
  assert.deepEqual(result.report,report);
  assert.equal(result.input,undefined);
  assert.equal((await s.status('b'.repeat(64))).error,'not_found');
  assert.equal(s.db.prepare("SELECT request_count FROM market_review_rate_limits WHERE bucket LIKE 'ai:neurons:%'").get().request_count,258);
  assert.equal((await s.send('/api/owner/assessments')).status,401);
  s.advance(8*86400000);
  assert.equal((await s.status(ticket.receipt)).error,'not_found');
  const record=await (await s.send('/api/owner/assessments/'+ticket.jobId,{headers:{
    'oai-authenticated-user-id':'owner', 'oai-authenticated-user-email':'owner@example.com',
  }})).json();
  assert.deepEqual(record.input.answers,input.answers);
  assert.deepEqual(record.report,report);
});

test('an oversized Arabic prompt gives an actionable error before storage or inference', async () => {
  const s = setup(async () => assert.fail('oversized input reached the provider'));
  const large = structuredClone(cases[1].input);
  for (const answer of large.answers) {
    answer.question = 'ع'.repeat(280);
    answer.answer = 'ب'.repeat(280);
  }
  assert.ok(Buffer.byteLength(JSON.stringify(large)) < 16384);
  const response = await s.submit(undefined, large);
  assert.equal(response.status, 413);
  assert.equal((await response.json()).error, 'request_too_large');
  assert.equal(s.db.prepare('SELECT count(*) AS n FROM report_jobs').get().n, 0);
});

test('concurrent requests cannot run duplicate analysis, and a lost connection can recover a stale lease', async () => {
  let release, started;
  const waiting = new Promise(resolve=>started=resolve);
  let calls=0;
  const s=setup(async () => {
    if (++calls===1) {started(); await new Promise(resolve=>release=resolve);}
    return {report,neurons:200};
  });
  const first=s.submit();
  await waiting;
  const duplicate=await (await s.submit()).json();
  assert.equal(duplicate.status,'processing');
  assert.equal((await s.status(duplicate.receipt)).status,'processing');
  assert.equal(calls,1);
  s.advance(120000);
  assert.equal((await s.status(duplicate.receipt)).status,'completed');
  release();
  await first;
  assert.equal(calls,2);
  assert.equal((await s.status(duplicate.receipt)).status,'completed');
});

test('invalid responses and provider errors preserve answers without disclosing internal details', async () => {
  for (const [failure,error] of [['daily_limit','daily_limit'],['internal secret','report_failed'],[null,'incomplete_report']]) {
    const s=setup(async()=>{if(failure) throw Error(failure);return {report:{}};});
    const ticket=await (await s.submit()).json();
    assert.deepEqual(await s.status(ticket.receipt),{status:'failed',error});
    const record=await s.store.get(ticket.jobId);
    assert.equal(record.input.idea.title,input.idea.title);
    assert.equal(record.report,null);
  }
});

test('no paid fallback, old billable endpoints disabled, daily budget enforced before inference',async()=>{
  let calls=0;
  const s=setup(async()=>{calls++; return {report,neurons:300};});
  assert.equal((await s.send('/api/market-review',{method:'POST'})).status,404);
  assert.deepEqual((await (await s.send('/api/market-review/status')).json()).configuredProviders,[]);
  s.db.prepare("INSERT INTO market_review_rate_limits VALUES (?,?,?)").run('ai:neurons:'+Math.floor(1800000000000/86400000),7900,1800086400000);
  const ticket=await (await s.submit()).json();
  assert.deepEqual(await s.status(ticket.receipt),{status:'failed',error:'daily_limit'});
  delete s.env.RADVERITY_AI_SECRET;
  assert.equal((await s.submit('b'.repeat(64))).status,503);
  assert.equal(calls,0);
});
