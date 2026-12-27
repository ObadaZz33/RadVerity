import assert from 'node:assert/strict';
import { classify } from '../worker/coaching.js';
import examples from './examples.json' with { type: 'json' };
import heldOut from './held-out.json' with { type: 'json' };

const seen = new Set(Object.values(examples).flat());
const results = Object.entries(heldOut).flatMap(([target, rows]) => rows.map(text => {
  assert(!seen.has(text), 'Duplicate example across training or evaluation');
  seen.add(text);
  const language = /\p{Script=Arabic}/u.test(text) ? 'ar' : 'en';
  return { target, language, predicted: classify(text) };
}));
for (const language of ['en', 'ar', 'all']) {
  const rows = results.filter(row => language === 'all' || row.language === language);
  const positive = rows.filter(row => row.target !== 'other');
  const selected = rows.filter(row => row.predicted !== 'other');
  const correct = row => row.predicted === row.target;
  console.log(language, {
    accuracy: [rows.filter(correct).length, rows.length],
    precision: [selected.filter(correct).length, selected.length],
    coverage: [selected.length, rows.length],
    relevantCasesWithCorrectNote: [positive.filter(correct).length, positive.length],
    falseSuggestions: selected.filter(row => row.target === 'other').length,
  });
}
