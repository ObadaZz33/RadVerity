import { writeFileSync } from 'node:fs';
import examples from './examples.json' with { type: 'json' };
import { features } from './features.js';

// Multinomial naïve Bayes on deduplicated words, with equal class priors.
const labels = Object.keys(examples);
const counts = new Map();
for (const [i, label] of labels.entries()) {
  for (const text of examples[label]) {
    for (const word of features(text)) {
      if (!counts.has(word)) counts.set(word, labels.map(() => 0));
      counts.get(word)[i]++;
    }
  }
}
const sum = values => values.reduce((a, b) => a + b, 0);
const vocabulary = [...counts].filter(([, row]) => sum(row) >= 2);
const smoothing = 0.5;
const totals = labels.map((_, i) => sum(vocabulary.map(([, row]) => row[i])) + smoothing * vocabulary.length);
const weights = Object.fromEntries(vocabulary.map(([word, row]) => [
  word, row.map((count, i) => +Math.log((count + smoothing) / totals[i]).toFixed(6)),
]));
writeFileSync(new URL('weights.json', import.meta.url), JSON.stringify({ labels, weights }, null, 2) + '\n');
console.log('Training examples', sum(Object.values(examples).map(rows => rows.length)), 'words', vocabulary.length);
