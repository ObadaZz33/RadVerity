import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  BrainCircuit,
  Check,
  CircleStop,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { DIMS, sigOf } from './model.js';
import {
  buildMarketReviewPayload,
  isMarketReviewReady,
  isMarketReviewStale,
  mergeMarketReviewResult,
  providerLabel,
  requestMarketReview,
  toDraftCheck,
} from './marketReview.js';

const TEXT = {
  en: {
    eyebrow: 'INDEPENDENT MARKET REVIEW',
    title: 'Pressure-test the idea with two AI perspectives.',
    intro:
      'OpenAI and Claude review the same evidence separately. Asturlab then combines their scores and shows where they disagree.',
    run: 'Run dual review',
    rerun: 'Run again',
    stop: 'Stop review',
    working: 'Two analysts are reviewing your idea…',
    requirements: 'Add an idea description and industry before running the market review.',
    edit: 'Complete idea details',
    original: 'Your assessment',
    provider: 'Provider review',
    score: 'score',
    ready: 'Ready',
    unavailable: 'Unavailable',
    connection: 'Connection required',
    failed: 'Could not complete',
    openai: 'OpenAI perspective',
    claude: 'Claude perspective',
    consensus: 'Combined view',
    combinedIntro:
      'The shared score averages the available provider reviews. Read the reasons before applying it.',
    apply: 'Use combined scores',
    restore: 'Use my scores',
    applied: 'Combined scores are active',
    selfActive: 'Your scores are active',
    stale: 'The idea changed after this review. Run it again before applying these scores.',
    disagreements: 'Where the analysts differ',
    similar: 'Comparable companies and products',
    blind: 'Blind spots',
    tests: 'What to test next',
    assets: 'Assets and advantage',
    noItems: 'No strong evidence was returned for this section.',
    gap: 'point gap',
    privacy:
      'Your idea is sent securely to OpenAI and Anthropic only when you run a review. API keys stay on the server.',
    advisory:
      'AI analysis can be incomplete. Verify company names and important claims before making a decision.',
    configure: 'The secure review service is ready, but its provider connections still need API credentials.',
    rate: 'You have reached the review limit. Try again in about 10 minutes.',
    generic: 'The review could not be completed. Please try again.',
    cancelled: 'The review was stopped.',
    confidence: 'Confidence',
    confidenceWords: { low: 'Low', medium: 'Medium', high: 'High' },
    providerErrors: {
      not_configured: 'API credential not connected yet.',
      rate_limited: 'This provider is temporarily rate limited.',
      authentication_failed: 'The provider credential needs attention.',
      invalid_response: 'The provider returned an unreadable response.',
      provider_unavailable: 'The provider is temporarily unavailable.',
    },
  },
  ar: {
    eyebrow: 'مراجعة سوق مستقلة',
    title: 'اختبر الفكرة من منظورين مختلفين للذكاء الاصطناعي.',
    intro: 'يراجع OpenAI وClaude الأدلة نفسها كلٌ على حدة، ثم يجمع أسطرلاب الدرجات ويبيّن مواضع الاختلاف.',
    run: 'تشغيل المراجعة المزدوجة',
    rerun: 'إعادة المراجعة',
    stop: 'إيقاف المراجعة',
    working: 'محللان يراجعان فكرتك الآن…',
    requirements: 'أضف وصف الفكرة والقطاع قبل تشغيل مراجعة السوق.',
    edit: 'إكمال تفاصيل الفكرة',
    original: 'تقييمك',
    provider: 'تقييم المزود',
    score: 'درجة',
    ready: 'جاهز',
    unavailable: 'غير متاح',
    connection: 'يلزم ربط الخدمة',
    failed: 'تعذّر الإكمال',
    openai: 'رؤية OpenAI',
    claude: 'رؤية Claude',
    consensus: 'الرؤية المشتركة',
    combinedIntro: 'الدرجة المشتركة هي متوسط المراجعات المتاحة. اقرأ الأسباب قبل تطبيقها.',
    apply: 'استخدام الدرجات المشتركة',
    restore: 'استخدام درجاتي',
    applied: 'الدرجات المشتركة مفعّلة',
    selfActive: 'درجاتك مفعّلة',
    stale: 'تغيّرت الفكرة بعد هذه المراجعة. أعد تشغيلها قبل تطبيق الدرجات.',
    disagreements: 'مواضع اختلاف المحللين',
    similar: 'شركات ومنتجات مشابهة',
    blind: 'نقاط عمياء',
    tests: 'ما الذي تختبره تاليًا',
    assets: 'الأصول والميزة',
    noItems: 'لم تظهر أدلة قوية لهذا القسم.',
    gap: 'نقطة فرق',
    privacy: 'لا تُرسل فكرتك إلى OpenAI وAnthropic إلا عند تشغيل المراجعة. تبقى مفاتيح API على الخادم.',
    advisory:
      'قد يكون تحليل الذكاء الاصطناعي غير مكتمل. تحقّق من أسماء الشركات والادعاءات المهمة قبل اتخاذ قرار.',
    configure: 'خدمة المراجعة الآمنة جاهزة، لكن يلزم إضافة بيانات اتصال مزودي الذكاء الاصطناعي.',
    rate: 'بلغت حد المراجعات. حاول مجددًا بعد نحو ١٠ دقائق.',
    generic: 'تعذّر إكمال المراجعة. حاول مرة أخرى.',
    cancelled: 'تم إيقاف المراجعة.',
    confidence: 'الثقة',
    confidenceWords: { low: 'منخفضة', medium: 'متوسطة', high: 'مرتفعة' },
    providerErrors: {
      not_configured: 'لم تتم إضافة مفتاح الاتصال بعد.',
      rate_limited: 'وصل المزود مؤقتًا إلى حد الاستخدام.',
      authentication_failed: 'بيانات اتصال المزود تحتاج إلى مراجعة.',
      invalid_response: 'أعاد المزود نتيجة غير قابلة للقراءة.',
      provider_unavailable: 'المزود غير متاح مؤقتًا.',
    },
  },
};

function ProviderCard({ name, provider, T, copy }) {
  const Icon = name === 'openai' ? Sparkles : BrainCircuit;
  const analysis = provider?.analysis;
  const label = providerLabel(name, T.dir === 'rtl' ? 'ar' : 'en');
  const status = provider?.ok
    ? copy.ready
    : provider?.error === 'not_configured'
      ? copy.connection
      : copy.failed;
  return (
    <article className={`ai-provider ${provider?.ok ? 'is-ready' : 'is-unavailable'}`}>
      <header>
        <span className="ai-provider-icon">
          <Icon size={19} aria-hidden="true" />
        </span>
        <div>
          <h3>{name === 'openai' ? copy.openai : copy.claude}</h3>
          <small>{label}</small>
        </div>
        <span className={`provider-status ${provider?.ok ? 'ok' : ''}`}>
          {provider?.ok && <Check size={12} />}
          {status}
        </span>
      </header>
      {analysis ? (
        <>
          <p className="ai-provider-summary">{analysis.summary}</p>
          <div className="ai-provider-scores">
            {DIMS.map((dimension) => (
              <div key={dimension.key}>
                <span>{T.dims[dimension.key].label}</span>
                <strong>{analysis.dims[dimension.key].score}</strong>
                <p>{analysis.dims[dimension.key].reason}</p>
              </div>
            ))}
          </div>
          <footer>
            {copy.confidence}:{' '}
            <strong>{copy.confidenceWords[analysis.confidence] || copy.confidenceWords.medium}</strong>
            {provider.model && <span>{provider.model}</span>}
          </footer>
        </>
      ) : (
        <p className="ai-provider-message">{copy.providerErrors[provider?.error] || copy.generic}</p>
      )}
    </article>
  );
}

function EvidenceList({ title, items, copy, render }) {
  return (
    <section className="ai-evidence-list">
      <h3>{title}</h3>
      {items?.length ? (
        <ul>
          {items.map((item, index) => (
            <li key={`${typeof item === 'string' ? item : item.name}-${index}`}>
              {render ? render(item) : item}
            </li>
          ))}
        </ul>
      ) : (
        <p>{copy.noItems}</p>
      )}
    </section>
  );
}

export default function MarketReview({ draft, score, T, language, patch, editIdea }) {
  const copy = TEXT[language === 'ar' ? 'ar' : 'en'];
  const existing = draft.check
    ? { providers: draft.check.providers, consensus: draft.check, generatedAt: draft.check.generatedAt }
    : null;
  const [result, setResult] = useState(existing);
  const [state, setState] = useState('idle');
  const [messageKey, setMessageKey] = useState('');
  const controller = useRef(null);
  const currentRequest = useRef(0);
  const mounted = useRef(true);
  const ready = isMarketReviewReady(draft, score);
  const stale = isMarketReviewStale(draft);

  useEffect(() => {
    setResult(
      draft.check
        ? { providers: draft.check.providers, consensus: draft.check, generatedAt: draft.check.generatedAt }
        : null,
    );
  }, [draft.id, draft.check?.generatedAt]);

  useEffect(
    () => () => {
      mounted.current = false;
      currentRequest.current += 1;
      controller.current?.abort();
    },
    [],
  );

  const run = async () => {
    if (!ready || state === 'loading') return;
    const abortController = new AbortController();
    const requestId = currentRequest.current + 1;
    currentRequest.current = requestId;
    controller.current = abortController;
    setState('loading');
    setMessageKey('');
    const payload = buildMarketReviewPayload(draft, score, T, language);
    const inputSignature = sigOf(draft);
    try {
      const { data, ok, status } = await requestMarketReview(payload, { signal: abortController.signal });
      if (!mounted.current || requestId !== currentRequest.current) return;
      if (data.providers) setResult((previous) => mergeMarketReviewResult(previous, data));
      if (!ok) {
        if (status === 503 || data.error === 'providers_not_configured') setMessageKey('configure');
        else if (status === 429 || data.error === 'rate_limited') setMessageKey('rate');
        else setMessageKey('generic');
        setState('error');
        return;
      }
      const check = toDraftCheck(data, inputSignature);
      patch({ check, useCheck: false });
      setResult(data);
      setState('success');
    } catch (error) {
      if (!mounted.current || requestId !== currentRequest.current) return;
      if (error?.name === 'AbortError') setMessageKey('cancelled');
      else setMessageKey('generic');
      setState('error');
    } finally {
      if (requestId === currentRequest.current) controller.current = null;
    }
  };

  const consensus = result?.consensus;
  const providers = result?.providers;
  const applied = Boolean(draft.useCheck && !stale);

  return (
    <section className="card ai-review" aria-labelledby="ai-review-title">
      <div className="ai-review-head">
        <span className="ai-review-mark">
          <Bot size={25} aria-hidden="true" />
        </span>
        <div>
          <div className="eyebrow">{copy.eyebrow}</div>
          <h2 id="ai-review-title">{copy.title}</h2>
          <p>{copy.intro}</p>
        </div>
        <div className="ai-review-head-action">
          {state === 'loading' ? (
            <button className="btn" type="button" onClick={() => controller.current?.abort()}>
              <CircleStop size={17} />
              {copy.stop}
            </button>
          ) : (
            <button className="btn primary" type="button" disabled={!ready} onClick={run}>
              {result ? <RefreshCw size={17} /> : <Sparkles size={17} />}
              {result ? copy.rerun : copy.run}
            </button>
          )}
        </div>
      </div>

      {!ready && (
        <div className="ai-review-notice">
          <AlertTriangle size={18} />
          <p>{copy.requirements}</p>
          <button type="button" onClick={editIdea}>
            {copy.edit}
          </button>
        </div>
      )}
      {state === 'loading' && (
        <div className="ai-review-loading" role="status" aria-live="polite">
          <span className="ai-spinner" />
          {copy.working}
        </div>
      )}
      {messageKey && state === 'error' && (
        <div className="ai-review-error" role="alert">
          <AlertTriangle size={18} />
          <p>{copy[messageKey]}</p>
        </div>
      )}
      {stale && (
        <div className="ai-review-stale" role="status">
          <AlertTriangle size={18} />
          <p>{copy.stale}</p>
        </div>
      )}

      {providers && (
        <div className="ai-provider-grid">
          {['openai', 'claude'].map((name) => (
            <ProviderCard key={name} name={name} provider={providers[name]} T={T} copy={copy} />
          ))}
        </div>
      )}

      {consensus && (
        <div className="ai-consensus">
          <div className="ai-consensus-head">
            <div>
              <span className="ai-kicker">{copy.consensus}</span>
              <h3>{consensus.summary}</h3>
              <p>{copy.combinedIntro}</p>
            </div>
            <span className="confidence-chip">
              {copy.confidence}: {copy.confidenceWords[consensus.confidence] || copy.confidenceWords.medium}
            </span>
          </div>
          <div className="ai-score-grid">
            {DIMS.map((dimension) => (
              <div className="ai-score" key={dimension.key}>
                <span>{T.dims[dimension.key].label}</span>
                <div>
                  <strong>{consensus.dims[dimension.key].score}</strong>
                  <small>/100</small>
                </div>
                <p>{consensus.dims[dimension.key].reason}</p>
                <div className="ai-score-track">
                  <i style={{ width: `${consensus.dims[dimension.key].score}%` }} />
                </div>
              </div>
            ))}
          </div>
          {consensus.disagreements?.length > 0 && (
            <section className="ai-disagreements">
              <h3>{copy.disagreements}</h3>
              <div>
                {consensus.disagreements.map((item) => (
                  <span key={item.dimension}>
                    {T.dims[item.dimension].label}
                    <strong>
                      {item.gap} {copy.gap}
                    </strong>
                  </span>
                ))}
              </div>
            </section>
          )}
          <div className="ai-evidence-grid">
            <EvidenceList
              title={copy.similar}
              copy={copy}
              items={consensus.similar}
              render={(item) => (
                <>
                  <strong>{item.name}</strong>
                  <span>{item.what}</span>
                  {item.lesson && <small>{item.lesson}</small>}
                </>
              )}
            />
            <EvidenceList title={copy.blind} copy={copy} items={consensus.blindSpots} />
            <EvidenceList title={copy.tests} copy={copy} items={consensus.tests} />
            <section className="ai-evidence-list">
              <h3>{copy.assets}</h3>
              <p>{consensus.assetView || copy.noItems}</p>
            </section>
          </div>
          <div className="ai-review-actions">
            <span className={applied ? 'is-applied' : ''}>{applied ? copy.applied : copy.selfActive}</span>
            {draft.useCheck ? (
              <button className="btn" type="button" onClick={() => patch({ useCheck: false })}>
                {copy.restore}
              </button>
            ) : (
              <button
                className="btn primary"
                type="button"
                disabled={stale}
                onClick={() => patch({ useCheck: true })}
              >
                <Check size={17} />
                {copy.apply}
              </button>
            )}
          </div>
        </div>
      )}

      <footer className="ai-review-foot">
        <span>
          <ShieldCheck size={15} />
          {copy.privacy}
        </span>
        <p>{copy.advisory}</p>
      </footer>
    </section>
  );
}
