import assert from 'node:assert/strict';
import model from '../cloudflare/experiment-model.json' with { type: 'json' };
import { predict } from '../cloudflare/head.js';
import { classify } from '../worker/coaching.js';
import { encode, trainingRows, workersAI } from './semantic-data.mjs';
import heldOut from './held-out.json' with { type: 'json' };

export async function evaluate(run = workersAI) {
  const seen = new Set(trainingRows.map((row) => row.text));
  const cases = Object.entries(heldOut).flatMap(([label, texts]) =>
    texts.map((text) => {
      assert(!seen.has(text), 'Duplicate training or evaluation example');
      seen.add(text);
      return { label, text, lang: /\p{Script=Arabic}/u.test(text) ? 'ar' : 'en' };
    }),
  );
  const results = (await encode(cases, run)).map((row) => ({
    expected: row.label,
    lang: row.lang,
    lexical: classify(row.text),
    semantic: predict(model, row.vector).label,
  }));
  for (const method of ['lexical', 'semantic']) {
    for (const lang of ['en', 'ar', 'both']) {
      const subset = results.filter((r) => lang === 'both' || r.lang === lang);
      const issued = subset.filter((r) => r[method] !== 'other');
      const correct = (r) => r.expected === r[method];
      const relevant = subset.filter((r) => r.expected !== 'other');
      console.log(method, lang, {
        precision: [issued.filter(correct).length, issued.length],
        recall: [issued.filter(correct).length, relevant.length],
        exact: [subset.filter(correct).length, subset.length],
        falseSuggestions: issued.filter((r) => r.expected === 'other').length,
      });
    }
  }
  return results;
}

if (import.meta.main) await evaluate();
