import test from 'node:test';
import assert from 'node:assert/strict';
import { REPORT_SCHEMA, runDetailedReport } from '../worker/report.js';

export function fixture(schema = REPORT_SCHEMA) {
  if (schema.type === 'object')
    return Object.fromEntries(Object.entries(schema.properties).map(([k, v]) => [k, fixture(v)]));
  if (schema.type === 'array')
    return Array.from({ length: Math.max(schema.minItems, 1) }, () => fixture(schema.items));
  if (schema.type === 'integer') return 12;
  return schema.enum?.[0] || 'هذه فقرة اختبار توضح أسباب التقييم وما يحتاج إلى تحقق من العميل والسوق.';
}
const input = {
  language: 'ar',
  idea: { title: 'متجر', description: 'متجر مستلزمات', industry: 'تجزئة' },
  selfScores: { product: 8, process: 0, position: 8, paradigm: 0 },
  answers: ['product', 'process', 'position', 'paradigm'].flatMap((dimension) =>
    [1, 2, 3].map((n) => ({ dimension, question: `سؤال ${n}`, answer: 'طريقة شائعة' })),
  ),
  assets: { needs: ['التوزيع'], answers: [{ question: 'الملكية', answer: 'أملكها' }] },
};
const payload = (report) => ({
  status: 'completed',
  output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(report) }] }],
});
test('provider preserves detailed paragraphs and includes asset evidence in strict non-stored request', async () => {
  const report = fixture();
  report.dims.product.rationale = 'شرح مفصل. '.repeat(130);
  const result = await runDetailedReport(input, { OPENAI_API_KEY: 'test-key' }, async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/responses');
    const body = JSON.parse(options.body);
    assert.equal(body.store, false);
    assert.equal(body.text.format.strict, true);
    assert.equal(JSON.parse(body.input).assets.answers[0].answer, 'أملكها');
    return Response.json(payload(report));
  });
  assert.equal(result.report.dims.product.rationale, report.dims.product.rationale);
});
test('provider rejects truncated, missing-section and out-of-range reports', async () => {
  const incomplete = payload(fixture());
  incomplete.status = 'incomplete';
  const missing = fixture();
  delete missing.assets;
  const invalid = fixture();
  invalid.dims.product.score = 101;
  for (const p of [incomplete, payload(missing), payload(invalid)])
    await assert.rejects(
      runDetailedReport(input, { OPENAI_API_KEY: 'test-key' }, async () => Response.json(p)),
      /incomplete_report/,
    );
});
test('invalid submission is rejected before making a provider request', async () => {
  await assert.rejects(
    runDetailedReport({}, { OPENAI_API_KEY: 'test-key' }, async () => {
      throw new Error('provider must not run');
    }),
    /invalid_request/,
  );
});
test('billing failure is distinguished from a temporary rate limit', async () => {
  for (const [code, expected] of [
    ['billing_not_active', 'report_not_configured'],
    ['insufficient_quota', 'report_not_configured'],
    ['rate_limit_exceeded', 'provider_busy'],
  ]) {
    await assert.rejects(
      runDetailedReport(input, { OPENAI_API_KEY: 'test-key' }, async () =>
        Response.json({ error: { code } }, { status: 429 }),
      ),
      new RegExp(expected),
    );
  }
});
