import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cases } from '../examples/analysis-cases.js';
import { validateReport } from '../worker/report.js';
import { cloudflarePayload, runCloudflareReport } from '../worker/cloudflare-report.js';

const env = { RADVERITY_AI_URL: 'https://analyst.example.test/run', RADVERITY_AI_SECRET: 'test-only-key' };
const [retail, exchange, low] = cases.map((entry) => entry.input);
const example = JSON.parse(readFileSync(new URL('../examples/cup-loop.json', import.meta.url))).report;

function modelReply() {
  const draft = structuredClone(example);
  for (const d of Object.values(draft.dims)) {
    delete d.meaning;
    delete d.selfAssessmentDifference;
    delete d.evidence;
    d.answerIndex = 2;
  }
  delete draft.confidence.basis;
  return draft;
}
function reply(response) {
  return async () => Response.json({ response });
}

test('the analyst sees the same evidence regardless of the founder’s numeric self-ratings', () => {
  const payload = cloudflarePayload(retail);
  assert.deepEqual(payload, cloudflarePayload(low));
  const [system, user] = payload.messages;
  assert.equal(system.role, 'system');
  assert.ok(!system.content.includes('KQ-77x'));
  assert.match(system.content, /temporary stall/);
  assert.doesNotMatch(cloudflarePayload(exchange).messages[0].content, /temporary stall/);
  assert.equal(user.role, 'user');
  const submitted = JSON.parse(user.content);
  assert.equal(submitted.idea.competitors, retail.idea.competitors);
  assert.deepEqual(submitted.assets, retail.assets);
  assert.deepEqual(submitted.feasibility, retail.feasibility);
  assert.equal(submitted.answers.process[1].answer, 'No measured savings');
  assert.equal(submitted.selfScores, undefined);
  assert.equal(payload.response_format.type, 'json_schema');
  assert.equal(payload.response_format.json_schema.type, 'object');
});

test('one private request yields a validated report with exact evidence and the real self-rating difference', async () => {
  const calls = [];
  const result = await runCloudflareReport({ ...retail, extra: 'not submitted' }, env, async (url, options) => {
    calls.push({ url, options });
    return Response.json({ response: modelReply(), usage: { total_tokens: 910, neurons: 247.2 } });
  });
  assert.equal(calls.length, 1);
  const [{ url, options }] = calls;
  assert.equal(url, env.RADVERITY_AI_URL);
  assert.equal(options.method, 'POST');
  assert.equal(options.redirect, 'error');
  assert.equal(options.headers.authorization, 'Bearer test-only-key');
  assert.ok(!options.body.includes('not submitted'));
  assert.ok(!options.body.includes('test-only-key'));
  assert.equal(validateReport(result.report), true);
  assert.equal(result.language, 'en');
  assert.equal(result.neurons, 247.2);
  assert.equal(result.report.dims.product.score, 25);
  assert.equal(result.report.summary.firstStep, result.report.actionPlan[0].action);
  assert.match(result.report.dims.product.selfAssessmentDifference, /75/);
  assert.match(result.report.dims.process.evidence[0], /No measured savings/);
  assert.match(result.report.confidence.basis, /live/i);
  assert.deepEqual(result.report.actionPlan, example.actionPlan);
  assert.ok(Number.isFinite(Date.parse(result.generatedAt)));
  assert.ok(!JSON.stringify(result).includes('test-only-key'));
});

test('Arabic string output uses Arabic definitions and evidence, including interleaved answers', async () => {
  const output = modelReply();
  output.summary.verdict = 'أهم تغيير هو تبادل فائض الخضار بين المتاجر قبل الإغلاق.';
  output.summary.understanding = 'تتشارك عدة متاجر في توزيع المخزون.';
  const input = { ...exchange, answers: [...exchange.answers].reverse() };
  output.dims.process.answerIndex = 1;
  const { report } = await runCloudflareReport(input, env, reply(JSON.stringify(output)));
  assert.equal(validateReport(report), true);
  assert.match(report.dims.process.meaning, /[ا-ي]/);
  assert.match(report.dims.process.evidence[0], /تنسيق شركاء مستقلين/);
  assert.match(report.dims.process.selfAssessmentDifference, /75/);
  assert.match(report.confidence.basis, /[ا-ي]/);
});

test('unverified percentages in suggested success criteria are flagged in the report language', async () => {
  for (const [input, verdict, target, guard] of [
    [retail, 'Routine shop', 'Sales up by 20%.', /proposed target/],
    [exchange, 'التوزيع مشترك', 'زيادة المبيعات بنسبة ٢٠٪.', /تحقّق من ملاءمة/],
  ]) {
    const draft = modelReply();
    draft.summary.verdict = verdict;
    draft.actionPlan[2].success = target;
    const { report } = await runCloudflareReport(input, env, reply(draft));
    assert.match(report.actionPlan[2].success, guard);
    assert.ok(report.actionPlan[2].success.endsWith(target));
  }
});

test('a plan that skips agreement or stacks invented percentages becomes a reversible pilot', async () => {
  for (const [input, verdict, action, guard] of [
    [retail, 'Routine shop', 'Start without a written agreement', /Before testing/],
    [exchange, 'التوزيع مشترك', 'تبادل الخضار دون اتفاق على تقاسم الخسائر', /قبل التجربة/],
    [exchange, 'التوزيع مشترك', 'قياس الأرباح', /راقب عميلًا/],
  ]) {
    const draft = modelReply();
    draft.summary.verdict = verdict;
    draft.actionPlan[0].action = action;
    if (action === 'قياس الأرباح') {
      draft.actionPlan[0].success = 'زيادة بنسبة ٢٠٪';
      draft.actionPlan[1].success = 'زيادة بنسبة 30%';
    }
    const {report} = await runCloudflareReport(input, env, reply(draft));
    assert.match(report.summary.firstStep, guard);
    assert.equal(report.summary.firstStep, report.actionPlan[0].action);
    assert.doesNotMatch(JSON.stringify(report.actionPlan), /[%٪]/);
    assert.match(report.actionPlan[2].success, /Stop if|توقّف إذا/);
    assert.equal(validateReport(report),true);
  }
});

test('bad input and insecure or absent endpoints are rejected before sending customer data', async () => {
  let sent = false;
  const fetcher = () => { sent = true; };
  await assert.rejects(runCloudflareReport({}, env, fetcher), /invalid_request/);
  const oversized = {
    ...exchange, answers: exchange.answers.map((item) => ({
      ...item, question: 'ع'.repeat(360), answer: 'ب'.repeat(360),
    })),
  };
  await assert.rejects(runCloudflareReport(oversized, env, fetcher), /invalid_request/);
  for (const config of [{}, { ...env, RADVERITY_AI_SECRET: '' }, { ...env, RADVERITY_AI_URL: 'http://example.test' }])
    await assert.rejects(runCloudflareReport(retail, config, fetcher), /report_not_configured/);
  assert.equal(sent, false);
});

test('truncated, unsupported, out-of-range or ungrounded reports never reach the viewer', async () => {
  const invalid = [undefined, '{', null, {}, 'unstructured'];
  for (const patch of [
    (d) => { d.dims.position.score = 101; },
    (d) => { d.dims.process.answerIndex = 4; },
    (d) => { delete d.demand; },
    (d) => { d.actionPlan.pop(); },
    (d) => { d.confidence.level = 'certain'; },
  ]) {
    const draft = modelReply();
    patch(draft);
    invalid.push(draft);
  }
  for (const value of invalid)
    await assert.rejects(runCloudflareReport(retail, env, reply(value)), /incomplete_report/);
  await assert.rejects(runCloudflareReport(exchange, env, reply(modelReply())), /incomplete_report/);
});

test('quota and service failures do not leak provider details, retry or fall back to another API', async () => {
  for (const [status, code, expected] of [
    [401, 'auth', 'report_not_configured'], [403, 'auth', 'report_not_configured'],
    [429, 'daily_limit', 'daily_limit'], [429, 'busy', 'provider_busy'], [502, 'unsafe', 'report_unavailable'],
  ]) {
    let calls = 0;
    await assert.rejects(runCloudflareReport(retail, env, async () => {
      calls++;
      return Response.json({ error: code, detail: 'private trace' }, { status });
    }), { message: expected });
    assert.equal(calls, 1);
  }
  await assert.rejects(runCloudflareReport(retail, env, async () => { throw new Error('private trace'); }),
    { message: 'report_unavailable' });
});
