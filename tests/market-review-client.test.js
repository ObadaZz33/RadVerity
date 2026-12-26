import test from 'node:test';
import assert from 'node:assert/strict';
import { I18N, QIDS, emptyDraft, evaluate, sigOf } from '../src/model.js';
import {
  buildMarketReviewPayload,
  isMarketReviewReady,
  isMarketReviewStale,
  mergeMarketReviewResult,
  providerLabel,
  requestMarketReview,
  toDraftCheck,
} from '../src/marketReview.js';

const completeDraft = () => ({
  ...emptyDraft('startup'),
  title: 'Regional repair network',
  desc: 'A verified network that coordinates repair shops and spare-parts suppliers.',
  industry: 'Consumer electronics repair',
  competitors: 'Independent repair shops',
  offer: 'service',
  market: 'b2c',
  form: 'both',
  answers: Object.fromEntries(QIDS.map((id, index) => [id, index % 5])),
});

test('requires complete diagnostic and idea context before a review', () => {
  const draft = completeDraft();
  const score = evaluate(draft);
  assert.equal(isMarketReviewReady(draft, score), true);
  assert.equal(isMarketReviewReady({ ...draft, desc: '' }, score), false);
  assert.equal(isMarketReviewReady({ ...draft, industry: '' }, score), false);
  assert.equal(isMarketReviewReady({ ...draft, answers: {} }, evaluate({ ...draft, answers: {} })), false);
});

test('builds a bounded bilingual provider payload without duplicating raw idea text', () => {
  const draft = {
    ...completeDraft(),
    title: 'A'.repeat(260),
    desc: 'ب'.repeat(16_000),
    competitors: 'C'.repeat(800),
  };
  const payload = buildMarketReviewPayload(draft, evaluate(draft), I18N.ar, 'ar');

  assert.equal(payload.language, 'ar');
  assert.equal(payload.idea.title.length, 200);
  assert.equal(payload.idea.description.length, 1600);
  assert.equal(payload.idea.competitors.length, 600);
  assert.equal(payload.answers.length, 12);
  assert.ok(payload.answers.every((answer) => answer.question && answer.answer));
  assert.equal('signature' in payload, false);
  assert.ok(new TextEncoder().encode(JSON.stringify(payload)).byteLength < 16 * 1024);
});

test('converts the server consensus into the existing draft check shape', () => {
  const consensus = {
    summary: 'Both providers see moderate novelty.',
    dims: {
      product: { score: 45, reason: 'Familiar offer.' },
      process: { score: 60, reason: 'New coordination.' },
      position: { score: 55, reason: 'Clear underserved group.' },
      paradigm: { score: 35, reason: 'Familiar revenue model.' },
    },
    similar: [],
    blindSpots: ['Supply density'],
    tests: ['Run a city pilot'],
    assetView: 'Partners control supply.',
    confidence: 'medium',
    disagreements: [{ dimension: 'process', gap: 25 }],
    sources: ['openai', 'claude'],
  };
  const response = {
    generatedAt: '2026-09-22T12:00:00.000Z',
    providers: { openai: { ok: true }, claude: { ok: true } },
    consensus,
  };

  const result = toDraftCheck(response, 'signature-1');

  assert.equal(result.dims.process.score, 60);
  assert.equal(result.inputSignature, 'signature-1');
  assert.equal(result.providers.claude.ok, true);
  assert.equal(result.disagreements[0].gap, 25);
  assert.deepEqual(result.tests, ['Run a city pilot']);
});

test('detects when idea inputs changed after the market review', () => {
  const draft = completeDraft();
  const checked = { ...draft, check: { inputSignature: sigOf(draft) } };
  assert.equal(isMarketReviewStale(checked), false);
  assert.equal(isMarketReviewStale({ ...checked, title: 'Changed title' }), true);
  assert.equal(isMarketReviewStale({ ...checked, unit: 'Changed unit' }), true);
  assert.equal(isMarketReviewStale({ ...checked, feas: 5 }), true);
  assert.equal(isMarketReviewStale({ ...checked, adopt: 95 }), true);
  assert.ok(sigOf({ ...draft, desc: 'X'.repeat(100_000) }).length < 5_000);
});

test('stale applied reviews fall back to personal scores', () => {
  const draft = completeDraft();
  const checked = {
    ...draft,
    useCheck: true,
    check: {
      inputSignature: sigOf(draft),
      dims: Object.fromEntries(
        ['product', 'process', 'position', 'paradigm'].map((key) => [key, { score: 10 }]),
      ),
    },
  };
  assert.equal(evaluate(checked).usesCheck, true);
  const edited = { ...checked, desc: `${checked.desc} Changed.` };
  assert.equal(evaluate(edited).usesCheck, false);
  assert.equal(evaluate(edited).cii, evaluate({ ...edited, useCheck: false }).cii);
});

test('preserves abort errors and rejects malformed successful reviews', async () => {
  const controller = new AbortController();
  const abortingFetch = async () => ({
    ok: true,
    status: 200,
    json: async () => {
      controller.abort();
      throw new DOMException('Stopped', 'AbortError');
    },
  });
  await assert.rejects(
    requestMarketReview({}, { signal: controller.signal, fetchImpl: abortingFetch }),
    (error) => error?.name === 'AbortError',
  );
  await assert.rejects(
    requestMarketReview({}, { fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({}) }) }),
    /invalid_response/,
  );
});

test('a failed rerun preserves the last usable consensus and its restore controls', () => {
  const previous = {
    providers: { openai: { ok: true }, claude: { ok: true } },
    consensus: { summary: 'Last usable review', dims: { product: { score: 40 } } },
  };
  const failed = {
    providers: {
      openai: { ok: false, error: 'provider_unavailable' },
      claude: { ok: false, error: 'provider_unavailable' },
    },
    consensus: null,
    error: 'review_unavailable',
  };
  const result = mergeMarketReviewResult(previous, failed);
  assert.equal(result.consensus.summary, 'Last usable review');
  assert.equal(result.providers.openai.ok, false);
});

test('uses clear provider labels in both languages', () => {
  assert.equal(providerLabel('openai', 'en'), 'OpenAI');
  assert.equal(providerLabel('claude', 'en'), 'Claude');
  assert.equal(providerLabel('consensus', 'en'), 'Combined view');
  assert.equal(providerLabel('consensus', 'ar'), 'الرؤية المشتركة');
});
