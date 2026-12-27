import assert from 'node:assert/strict';
import test from 'node:test';
import service from '../cloudflare/analysis.js';
import { selectExperiment } from '../cloudflare/experiments.js';
import { WIDTH, ENCODER, predict } from '../cloudflare/head.js';
import model from '../cloudflare/experiment-model.json' with { type: 'json' };
import { notes } from '../worker/coaching.js';
import { trainingRows } from '../training/semantic-data.mjs';
import heldOut from '../training/held-out.json' with { type: 'json' };
import { cloudflarePayload } from '../worker/cloudflare-report.js';
import { cases } from '../examples/analysis-cases.js';

// Exercise the actual learned rows using vectors aligned with each class.
// See training/evaluate-semantic.mjs for testing with real Workers AI embeddings.
function aligned(label) {
  const row = model.rows[model.labels.indexOf(label)];
  return row.values.map((v, j) => model.center.values[j] * model.center.scale + v * row.scale);
}
const simulate = (label) => ({ run: async () => ({ data: [aligned(label)], usage: { neurons: 0.125 } }) });
const payload = cloudflarePayload(cases[0].input);

test('the packaged head covers the fixed experiments and excludes test descriptions', () => {
  assert.equal(model.encoder, ENCODER);
  assert.equal(model.samples, trainingRows.length);
  assert.equal(model.center.values.length, WIDTH);
  assert.deepEqual(model.labels, [...Object.keys(notes), 'other'].sort());
  const seen = new Set(trainingRows.map((r) => r.text));
  assert.equal(seen.size, trainingRows.length);
  for (const item of Object.values(heldOut).flat()) assert.ok(!seen.has(item));
  for (const label of model.labels) {
    assert.equal(predict(model, aligned(label)).label, label);
  }
  assert.throws(() => predict(model, [1, 2]));
  assert.throws(() => predict(model, Array(WIDTH).fill(NaN)));
  assert.throws(() => predict(model, Array(WIDTH).fill(0)));
});

test('the selector chooses at most one fixed hint and preserves the original evidence and rubric', async () => {
  const messages = structuredClone(payload.messages);
  const user = JSON.parse(messages[1].content);
  user.language = 'ar';
  user.idea.description = 'منصة تربط العائلات بالمدرسين. SECRET_MARKER';
  messages[1].content = JSON.stringify(user);
  const { messages: updated, cost } = await selectExperiment(simulate('marketplace'), messages);
  assert.equal(cost, 0.125);
  assert.ok(updated[0].content.includes(notes.marketplace.ar));
  assert.ok(!updated[0].content.includes('SECRET_MARKER'));
  assert.equal(updated[0].content.replace(notes.marketplace.ar, notes.retail.en), messages[0].content);
  assert.deepEqual(updated[1], messages[1]);
  const skipped = await selectExperiment(simulate('other'), messages);
  assert.ok(!skipped.messages[0].content.includes(notes.retail.en));
});

test('an invalid vector or delayed embedding leaves the original request usable', async () => {
  for (const ai of [{ run: async () => ({ data: [[1]] }) }, { run: () => new Promise(() => {}) }]) {
    const result = await selectExperiment(ai, payload.messages, 5);
    assert.deepEqual(result, { messages: payload.messages, cost: 8 });
  }
});

test('generation includes the semantic hint and both models count towards the budget', async () => {
  for (const usage of [{ neurons: 275 }, undefined]) {
    const calls = [];
    const request = new Request('https://worker.invalid/analyze', {
      method: 'POST',
      headers: { authorization: 'Bearer example', 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const res = await service.fetch(request, {
      RADVERITY_AI_SECRET: 'example',
      AI: {
        async run(model, options) {
          calls.push(model);
          if (model === ENCODER) return simulate('software').run();
          assert.ok(options.messages[0].content.includes(notes.software.en));
          return { response: {}, usage };
        },
      },
    });
    assert.equal(res.status, 200);
    assert.deepEqual(calls, [ENCODER, '@cf/meta/llama-3.3-70b-instruct-fp8-fast']);
    assert.equal((await res.json()).usage?.neurons, usage ? 275.125 : undefined);
  }
});
