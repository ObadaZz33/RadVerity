import test from 'node:test';
import assert from 'node:assert/strict';
import service from '../cloudflare/analysis.js';
import { cloudflarePayload } from '../worker/cloudflare-report.js';
import { cases } from '../examples/analysis-cases.js';

const secret = 'a'.repeat(64);
const payload = cloudflarePayload(cases[0].input);
const send = (env, body = payload, token = secret, path = '/analyze') =>
  service.fetch(
    new Request('https://worker.invalid' + path, {
      method: 'POST',
      headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
    env,
  );

test('untrusted callers cannot reach inference, supply arbitrary models, or raise token limits', async () => {
  let calls = 0;
  const env = {
    AI: {
      run() {
        calls++;
      },
    },
    RADVERITY_AI_SECRET: secret,
  };
  assert.equal((await send(env, payload, 'bad')).status, 401);
  assert.equal((await send({ AI: env.AI })).status, 401);
  assert.equal((await send(env, payload, secret, '/')).status, 404);
  assert.equal((await send(env, { ...payload, max_tokens: 8000 })).status, 400);
  assert.equal(
    (
      await send(env, {
        ...payload,
        messages: [{ role: 'system', content: 'x'.repeat(19000) }, payload.messages[1]],
      })
    ).status,
    400,
  );
  assert.equal(calls, 0);
});

test('only the two approved models run and a failed embedding retains the original prompt', async () => {
  const result = { response: { summary: {} }, usage: { neurons: 199 } };
  const calls = [];
  const res = await send(
    {
      RADVERITY_AI_SECRET: secret,
      AI: {
        run: async (model, options) => {
          calls.push([model, options]);
          if (model === '@cf/qwen/qwen3-embedding-0.6b') throw new Error('selector unavailable');
          assert.equal(model, '@cf/meta/llama-3.3-70b-instruct-fp8-fast');
          assert.deepEqual(options, payload);
          return result;
        },
      },
    },
    { ...payload, model: 'other', stream: true, tools: [{}] },
  );
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.deepEqual(calls, [
    ['@cf/qwen/qwen3-embedding-0.6b', { text: [cases[0].input.idea.description] }],
    ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', payload],
  ]);
  assert.deepEqual(await res.json(), { response: result.response, usage: { neurons: 207 } });
});

test('usage errors are sanitized and never fall back to another model', async () => {
  const r = await send({
    RADVERITY_AI_SECRET: secret,
    AI: {
      run: async () => {
        throw new Error('Exceeded daily free allocation: private details');
      },
    },
  });
  assert.equal(r.status, 429);
  assert.deepEqual(await r.json(), { error: 'daily_limit' });
});
