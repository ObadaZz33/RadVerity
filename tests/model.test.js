import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluate,
  emptyDraft,
  QIDS,
  DIMS,
  I18N,
  qText,
  SAMPLE_DATA,
  SAMPLE_ASSETS,
  exportMarkdown,
} from '../src/model.js';

const score = (answer, extras = {}) =>
  evaluate({ ...emptyDraft(), answers: Object.fromEntries(QIDS.map((q) => [q, answer])), ...extras });
test('unchanged source formulas: minimum, midpoint and maximum novelty', () => {
  const low = score(0),
    middle = score(2),
    high = score(4);
  assert.deepEqual([low.cii, low.risk, low.ease, low.impact], [0, 37.5, 50, 0]);
  assert.deepEqual([middle.cii, middle.risk, middle.ease, middle.impact], [50, 50, 42.5, 50]);
  assert.deepEqual([high.cii, high.risk, high.ease, high.impact], [100, 62.5, 35, 100]);
  assert.equal(high.archetype, 'game');
  assert.equal(low.archetype, 'feature');
});
test('execution evidence changes risk without changing innovation', () => {
  const ready = score(2, { feas: 100, adopt: 0 });
  const difficult = score(2, { feas: 0, adopt: 100 });
  assert.equal(ready.cii, difficult.cii);
  assert.equal(ready.risk, 12.5);
  assert.equal(difficult.risk, 87.5);
  assert.equal(ready.ease, 85);
  assert.equal(difficult.ease, 0);
});
test('all twelve audience-specific questions remain complete in both languages', () => {
  for (const lang of ['en', 'ar'])
    for (const ctx of ['org', 'startup']) {
      for (const dim of DIMS)
        for (let k = 0; k < 3; k++) {
          const q = qText(I18N[lang], dim.key, k, ctx);
          assert.ok(q.t?.length > 0);
          assert.equal(q.o.length, 5);
          assert.ok(q.o.every((o) => typeof o === 'string' && o.length > 0));
        }
    }
});
test('all six original examples produce complete exportable assessments', () => {
  for (const lang of ['en', 'ar']) {
    const examples = SAMPLE_DATA.map(([answers, feas, adopt, ctx], i) => {
      const idea = {
        ...emptyDraft(ctx || 'org'),
        title: I18N[lang].samples[i][0],
        answers: Object.fromEntries(QIDS.map((q, k) => [q, answers[k]])),
        feas,
        adopt,
        assets: SAMPLE_ASSETS[i],
      };
      const s = evaluate(idea);
      assert.equal(s.answered, 12);
      assert.ok(s.fit);
      for (const key of ['cii', 'ease', 'risk', 'impact']) assert.ok(s[key] >= 0 && s[key] <= 100);
      return { ...idea, s };
    });
    const markdown = exportMarkdown(examples, null, I18N[lang]);
    examples.forEach((i) => assert.ok(markdown.includes(i.title)));
    assert.ok(!markdown.includes('undefined'));
    assert.ok(!markdown.includes('NaN'));
  }
});
test('partial answers remain explicitly incomplete', () => {
  assert.equal(evaluate(emptyDraft()).answered, 0);
  const partial = evaluate({ ...emptyDraft(), answers: { product0: 4 } });
  assert.equal(partial.answered, 1);
  assert.equal(partial.product, 100);
  assert.equal(partial.fit, null);
});
