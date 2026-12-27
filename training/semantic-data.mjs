import { ENCODER, WIDTH } from '../cloudflare/head.js';
import examples from './examples.json' with { type: 'json' };
import extra from './semantic-examples.json' with { type: 'json' };

export const trainingRows = Object.entries(examples).flatMap(([label, rows]) =>
  [...rows, ...extra[label]].map((text) => ({ label, text })),
);

export async function encode(rows, run) {
  const result = [];
  for (let i = 0; i < rows.length; i += 16) {
    const batch = rows.slice(i, i + 16);
    const vectors = await run(batch.map((row) => row.text));
    if (vectors.length !== batch.length) throw new Error('Incomplete vector batch');
    for (const [j, vector] of vectors.entries()) {
      if (vector.length !== WIDTH || !vector.every(Number.isFinite)) throw new Error('Invalid vector');
      result.push({ ...batch[j], vector: vector.map((v) => Math.round(v * 1e6) / 1e6) });
    }
  }
  return result;
}

export async function workersAI(text) {
  const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account } = process.env;
  if (!token || !account) throw new Error('Configure the Workers AI credentials listed in docs/training.md');
  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/ai/run/${ENCODER}`,
    {
      method: 'POST',
      redirect: 'error',
      headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
      body: JSON.stringify({ text }),
    },
  );
  if (!res.ok) throw new Error('Workers AI embedding request failed (' + res.status + ')');
  return (await res.json()).result.data;
}
