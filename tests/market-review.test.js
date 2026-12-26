import test from 'node:test';
import assert from 'node:assert/strict';
import {
  combineProviderResults,
  normaliseProviderResult,
  runMarketReview,
  validateMarketInput,
} from '../worker/market-review.js';

const scores = { product: 40, process: 55, position: 65, paradigm: 30 };
const validInput = {
  language: 'en',
  idea: {
    title: 'Shared cold-chain marketplace',
    description: 'A shared logistics network for independent food producers.',
    industry: 'Food logistics',
    competitors: 'Traditional third-party logistics providers',
    context: 'startup',
  },
  selfScores: scores,
  answers: Array.from({ length: 12 }, (_, index) => ({
    dimension: ['product', 'process', 'position', 'paradigm'][Math.floor(index / 3)],
    question: `Question ${index + 1}`,
    answer: `Answer ${index + 1}`,
  })),
  feasibility: { build: 60, adoptionRisk: 45 },
};

const providerResult = (offset = 0) => ({
  summary: 'The idea combines familiar logistics services in a less familiar operating model.',
  dims: {
    product: { score: 40 + offset, reason: 'The service bundle is familiar.' },
    process: { score: 55 + offset, reason: 'The shared operating process is less common.' },
    position: { score: 65 + offset, reason: 'It serves producers incumbents often overlook.' },
    paradigm: { score: 30 + offset, reason: 'The revenue model remains recognizable.' },
  },
  similar: [
    {
      name: 'ColdChain Co-op',
      what: 'Pools regional refrigerated transport.',
      kind: 'analog',
      lesson: 'Start with one dense region.',
    },
  ],
  blindSpots: ['Supplier density may be too low outside major farming regions.'],
  tests: ['Measure weekly shipment density in one launch region.'],
  confidence: 'medium',
});

test('validates and bounds market-review input', () => {
  const result = validateMarketInput({
    ...validInput,
    idea: { ...validInput.idea, title: `  ${'A'.repeat(260)}  ` },
  });

  assert.equal(result.idea.title.length, 200);
  assert.equal(result.answers.length, 12);
  assert.equal(result.language, 'en');
  assert.throws(
    () => validateMarketInput({ ...validInput, idea: { ...validInput.idea, industry: '' } }),
    /industry/i,
  );
  assert.throws(
    () => validateMarketInput({ ...validInput, answers: validInput.answers.slice(0, 11) }),
    /12 answers/i,
  );
});

test('normalises provider scores and bounded evidence', () => {
  const raw = providerResult();
  raw.dims.product.score = -20;
  raw.dims.process.score = 140;
  raw.similar.push({ name: '', what: 'ignored' });
  raw.confidence = 'certain';

  const result = normaliseProviderResult(raw);

  assert.equal(result.dims.product.score, 0);
  assert.equal(result.dims.process.score, 100);
  assert.equal(result.similar.length, 1);
  assert.equal(result.confidence, 'medium');
  assert.equal(result.tests.length, 1);
});

test('rejects missing or nonnumeric provider scores', () => {
  for (const invalid of [null, '', false, '42']) {
    const raw = providerResult();
    raw.dims.product.score = invalid;
    assert.equal(normaliseProviderResult(raw), null);
  }
});

test('combines provider scores and identifies material disagreement', () => {
  const openai = normaliseProviderResult(providerResult(0));
  const claudeRaw = providerResult(0);
  claudeRaw.dims.product.score = 80;
  claudeRaw.dims.process.score = 45;
  claudeRaw.blindSpots = ['Regional regulation may slow onboarding.'];
  const claude = normaliseProviderResult(claudeRaw);

  const result = combineProviderResults([
    { provider: 'openai', analysis: openai },
    { provider: 'claude', analysis: claude },
  ]);

  assert.equal(result.dims.product.score, 60);
  assert.equal(result.dims.process.score, 50);
  assert.deepEqual(result.disagreements, [{ dimension: 'product', gap: 40 }]);
  assert.equal(result.blindSpots.length, 2);
  assert.match(result.summary, /OpenAI and Claude/i);
});

test('localises the consensus introduction for Arabic reviews', () => {
  const analysis = normaliseProviderResult(providerResult());
  const result = combineProviderResults(
    [
      { provider: 'openai', analysis },
      { provider: 'claude', analysis },
    ],
    'ar',
  );
  assert.match(result.summary, /^راجع OpenAI وClaude/);
});

test('returns a useful partial review when one provider fails', async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    if (String(url).includes('openai.com')) {
      return new Response(JSON.stringify({ output_text: JSON.stringify(providerResult()) }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    return new Response(JSON.stringify({ error: { message: 'temporary failure' } }), {
      status: 503,
      headers: { 'content-type': 'application/json' },
    });
  };

  const result = await runMarketReview(
    validInput,
    { OPENAI_API_KEY: 'openai-test', ANTHROPIC_API_KEY: 'anthropic-test' },
    fetchImpl,
  );

  assert.equal(calls.length, 2);
  assert.equal(result.providers.openai.ok, true);
  assert.equal(result.providers.claude.ok, false);
  assert.equal(result.providers.claude.error, 'provider_unavailable');
  assert.equal(result.consensus.dims.position.score, 65);
});

test('reports both providers as unconfigured without making a request', async () => {
  let calls = 0;
  const result = await runMarketReview(validInput, {}, async () => {
    calls += 1;
    throw new Error('fetch should not be called');
  });

  assert.equal(calls, 0);
  assert.deepEqual(result.configuredProviders, []);
  assert.equal(result.providers.openai.error, 'not_configured');
  assert.equal(result.providers.claude.error, 'not_configured');
  assert.equal(result.consensus, null);
});
