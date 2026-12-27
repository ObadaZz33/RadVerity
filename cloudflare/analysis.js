// Independent Cloudflare Worker. No database, visitor receipts, logging or client API keys.
import { selectExperiment } from './experiments.js';
import { addMeasure } from './measure.js';

const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const reply = (value, status = 200) =>
  Response.json(value, {
    status,
    headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
  });

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/analyze') return reply({ error: 'not_found' }, 404);
    if (request.method !== 'POST') return reply({ error: 'method_not_allowed' }, 405);
    const token = env.RADVERITY_AI_SECRET;
    if (!token || request.headers.get('authorization') !== 'Bearer ' + token)
      return reply({ error: 'unauthorized' }, 401);
    if (
      !request.headers.get('content-type')?.startsWith('application/json') ||
      Number(request.headers.get('content-length')) > 48000
    )
      return reply({ error: 'invalid_request' }, 400);
    const payload = await request.json().catch(() => null);
    const { messages, max_tokens, response_format } = payload || {};
    if (
      !Array.isArray(messages) ||
      messages.length !== 2 ||
      messages[0]?.role !== 'system' ||
      messages[1]?.role !== 'user' ||
      messages.some((m) => typeof m.content !== 'string' || !m.content.trim()) ||
      new TextEncoder().encode(messages[0].content + messages[1].content).length > 18500 ||
      !Number.isInteger(max_tokens) ||
      max_tokens < 1 ||
      max_tokens > 3600 ||
      response_format?.type !== 'json_schema' ||
      response_format.json_schema?.type !== 'object'
    )
      return reply({ error: 'invalid_request' }, 400);
    try {
      const experiment = await selectExperiment(env.AI, messages);
      const result = await env.AI.run(MODEL, {
        messages: experiment.messages.map(({ role, content }) => ({ role, content })),
        max_tokens,
        temperature: 0.2,
        response_format,
      });
      const usage = result.usage;
      // Missing generation usage leaves the full site reservation intact.
      const combined =
        Number.isFinite(usage?.neurons) && usage.neurons > 0
          ? { ...usage, neurons: usage.neurons + experiment.cost }
          : usage;
      return reply({ response: addMeasure(result.response, experiment.choice), usage: combined });
    } catch (err) {
      const detail = String(err?.message || '');
      if (/daily|free allocation|neurons limit|quota exceeded/i.test(detail))
        return reply({ error: 'daily_limit' }, 429);
      if (err?.status === 429 || /capacity|rate limit|3040/i.test(detail))
        return reply({ error: 'provider_busy' }, 429);
      return reply({ error: 'report_unavailable' }, 502);
    }
  },
};
