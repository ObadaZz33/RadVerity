import { writeFileSync } from 'node:fs';
import { trainHead } from './fit-head.js';
import { encode, trainingRows, workersAI } from './semantic-data.mjs';

export async function train(run = workersAI) {
  if (new Set(trainingRows.map((r) => r.text)).size !== trainingRows.length)
    throw new Error('Duplicate example');
  const model = trainHead(await encode(trainingRows, run));
  writeFileSync(
    new URL('../cloudflare/experiment-model.json', import.meta.url),
    JSON.stringify(model) + '\n',
  );
  console.log({
    encoder: model.encoder,
    samples: model.samples,
    labels: model.labels,
    threshold: model.threshold,
  });
}

if (import.meta.main) await train();
