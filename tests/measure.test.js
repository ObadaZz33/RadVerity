import assert from 'node:assert/strict';
import test from 'node:test';
import { addMeasure } from '../cloudflare/measure.js';

const sample = {
  demand: { test: 'Offer a free sample.', evidence: 'No orders yet.' },
  dims: { product: { score: 20 } },
};
const high = { label: 'subscription', share: 0.81, language: 'en' };

test('free trials are supplemented with a voluntary paid renewal test', () => {
  const result = addMeasure(sample, high);
  assert.match(result.demand.test, /optional renewal at the intended price/);
  assert.equal(result.demand.evidence, sample.demand.evidence);
  assert.deepEqual(result.dims, sample.dims);
  assert.equal(addMeasure(result, high), result);
  assert.equal(sample.demand.test, 'Offer a free sample.');
});

test('native object and serialized reports preserve their shape in Arabic and English', () => {
  for (const label of ['delivery', 'marketplace', 'retail', 'software', 'subscription']) {
    const input = JSON.stringify({ demand: { test: 'جرّب الخدمة مع عميل واحد.' } });
    const out = addMeasure(input, { ...high, label, language: 'ar' });
    assert.equal(typeof out, 'string');
    const parts = JSON.parse(out).demand.test.split('\n\n');
    assert.equal(parts.length, 2);
    assert.match(parts[1], /\p{Script=Arabic}/u);
    assert.equal(addMeasure(out, { ...high, label, language: 'ar' }), out);
  }
});

test('no extra note on weak matches, missing fields, invalid drafts or an existing measurement', () => {
  for (const choice of [undefined, { ...high, label: 'other' }, { ...high, share: 0.5 }]) {
    assert.equal(addMeasure(sample, choice), sample);
  }
  for (const draft of [
    null,
    'bad json',
    {},
    { demand: { test: ' ' } },
    { demand: { test: 'x'.repeat(7999) } },
    { demand: { test: 'Count paid renewals after the pilot.' } },
  ]) {
    assert.equal(addMeasure(draft, high), draft);
  }
});
