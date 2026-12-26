import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorker } from '../worker/router.js';

const request = (body, overrides = {}) =>
  new Request('https://radverity.com/api/report', {
    method: 'POST',
    headers: { origin: 'https://radverity.com', 'content-type': 'application/json', ...overrides },
    body: JSON.stringify(body),
  });
const input = {
  language: 'ar',
  idea: { title: 'Refill', description: 'Household refill shop', industry: 'Retail' },
  selfScores: { product: 20, process: 20, position: 10, paradigm: 0 },
  answers: ['product', 'process', 'position', 'paradigm'].flatMap((dimension) =>
    [1, 2, 3].map((n) => ({ dimension, question: `Question ${n}`, answer: 'Existing practice' })),
  ),
  feasibility: { build: 100, adoptionRisk: 70 },
  assets: { needs: ['Distribution'], answers: [{ question: 'Ownership?', answer: 'Already owned' }] },
};
const db = () => {
  const counts = new Map();
  return {
    prepare: () => ({
      bind: (bucket) => ({
        first: async () => {
          const count = (counts.get(bucket) || 0) + 1;
          counts.set(bucket, count);
          return { count };
        },
        run: async () => ({ success: true }),
      }),
    }),
  };
};

test('Finish report route returns the generated report and never echoes the server credential', async () => {
  const worker = createWorker({
    assets: {},
    runReview: async () => null,
    runReport: async (value) => ({
      report: { summary: { verdict: value.idea.title } },
      generatedAt: '2026-10-05T00:00:00Z',
    }),
  });
  const response = await worker.fetch(request(input), { OPENAI_API_KEY: 'test-private-secret', DB: db() });
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.report.summary.verdict, 'Refill');
  assert.ok(!JSON.stringify(result).includes('test-private-secret'));
});

test('report service without credentials fails clearly instead of generating a pretend report', async () => {
  const worker = createWorker({
    assets: {},
    runReview: async () => null,
    runReport: async () => {
      throw new Error('Must not call');
    },
  });
  const response = await worker.fetch(request(input), {});
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error, 'report_not_configured');
});

test('report route rejects foreign origins before running the paid provider', async () => {
  const worker = createWorker({
    assets: {},
    runReview: async () => null,
    runReport: async () => {
      throw new Error('Must not call');
    },
  });
  const response = await worker.fetch(request(input, { origin: 'https://other.example' }), {
    OPENAI_API_KEY: 'test',
    DB: db(),
  });
  assert.equal(response.status, 403);
});

test('report route enforces a persistent shared IP quota', async () => {
  const env = { OPENAI_API_KEY: 'test', DB: db() };
  const config = { assets: {}, runReview: async () => null, runReport: async () => ({ report: {} }) };
  for (let i = 0; i < 3; i++)
    assert.equal((await createWorker(config).fetch(request(input), env)).status, 200);
  const limited = await createWorker(config).fetch(request(input), env);
  assert.equal(limited.status, 429);
});

export { input };
