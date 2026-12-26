import { DIMS, QIDS, qText, sigOf } from './model.js';

const clip = (value, length) =>
  String(value ?? '')
    .trim()
    .slice(0, length);

export function isMarketReviewReady(draft, score) {
  return Boolean(
    draft &&
      score?.answered === QIDS.length &&
      clip(draft.title, 200) &&
      clip(draft.desc, 1600) &&
      clip(draft.industry, 240),
  );
}

export function buildMarketReviewPayload(draft, score, translations, language = 'en') {
  const answers = DIMS.flatMap((dimension) =>
    [0, 1, 2].map((questionIndex) => {
      const question = qText(translations, dimension.key, questionIndex, draft.ctx);
      const answerIndex = draft.answers?.[`${dimension.key}${questionIndex}`];
      return {
        dimension: dimension.key,
        question: clip(question.t, 300),
        answer: clip(question.o?.[answerIndex], 300),
      };
    }),
  );

  return {
    language: language === 'ar' ? 'ar' : 'en',
    idea: {
      title: clip(draft.title, 200),
      description: clip(draft.desc, 1600),
      industry: clip(draft.industry, 240),
      competitors: clip(draft.competitors, 600),
      context: draft.ctx,
      offer: draft.offer,
      market: draft.market,
      form: draft.form,
      unit: clip(draft.unit, 200),
    },
    selfScores: Object.fromEntries(DIMS.map(({ key }) => [key, Math.round(Number(score.self?.[key]) || 0)])),
    answers,
    feasibility: {
      build: Number.isFinite(Number(draft.feas)) ? Number(draft.feas) : 50,
      adoptionRisk: Number.isFinite(Number(draft.adopt)) ? Number(draft.adopt) : 50,
    },
  };
}

const abortError = (signal) => {
  if (signal?.reason instanceof Error) return signal.reason;
  return new DOMException('The review was stopped.', 'AbortError');
};

const validReviewResponse = (value) =>
  Boolean(
    value &&
      typeof value === 'object' &&
      value.providers &&
      value.consensus &&
      DIMS.every(({ key }) => Number.isFinite(value.consensus?.dims?.[key]?.score)),
  );

export async function requestMarketReview(payload, { signal, fetchImpl = fetch } = {}) {
  const response = await fetchImpl('/api/market-review', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });
  let data;
  try {
    data = await response.json();
  } catch (error) {
    if (signal?.aborted || error?.name === 'AbortError') throw abortError(signal);
    throw new Error('invalid_response');
  }
  if (signal?.aborted) throw abortError(signal);
  if (response.ok && !validReviewResponse(data)) throw new Error('invalid_response');
  return { data, ok: response.ok, status: response.status };
}

export function toDraftCheck(response, inputSignature) {
  return {
    ...response.consensus,
    providers: response.providers,
    generatedAt: response.generatedAt,
    inputSignature,
  };
}

export function mergeMarketReviewResult(previous, next) {
  if (!next || typeof next !== 'object') return previous;
  return {
    ...next,
    consensus: next.consensus || previous?.consensus || null,
  };
}

export function isMarketReviewStale(draft) {
  return Boolean(draft?.check?.inputSignature && draft.check.inputSignature !== sigOf(draft));
}

export function providerLabel(provider, language = 'en') {
  if (provider === 'openai') return 'OpenAI';
  if (provider === 'claude') return 'Claude';
  return language === 'ar' ? 'الرؤية المشتركة' : 'Combined view';
}
