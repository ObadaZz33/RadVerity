import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  Layers3,
  LayoutDashboard,
  FolderOpen,
  BookOpen,
  Download,
  Plus,
  Package,
  Workflow,
  Crosshair,
  Orbit,
  Building2,
  Rocket,
  Info,
  Lightbulb,
  CircleHelp,
  ShieldCheck,
  Clock3,
  X,
  Trash2,
  Menu,
  Gauge,
  Target,
  BriefcaseBusiness,
  Users,
  Laptop,
  Box,
  Handshake,
  Copy,
  CheckCheck,
  Flag,
  Wallet,
  Ruler,
  Network,
  AlertTriangle,
} from 'lucide-react';
import {
  I18N,
  PALETTE,
  DIMS,
  QIDS,
  TOTAL_Q,
  ASSET_Q,
  ASSET_NEEDS,
  emptyAssets,
  assetText,
  evaluate,
  isS,
  archText,
  qText,
  buildAdvice,
  insights,
  exportMarkdown,
  SAMPLE_DATA,
  SAMPLE_ASSETS,
  emptyDraft,
  uid,
  loadStore,
  nextColor,
  r0,
  bandIdx,
} from './model.js';
import MarketReview from './MarketReview.jsx';
import './styles.css';

const icons = { product: Package, process: Workflow, position: Crosshair, paradigm: Orbit };
const dimColors = ['#8f5d0a', '#2d5a8e', '#9a5429', '#6f568c'];
const dimSurfaces = ['#fff5dc', '#edf3fa', '#fff1e8', '#f4eff8'];
const copy = {
  en: {
    workspace: 'INNOVATION WORKSPACE',
    assessment: 'Assessment',
    saved: 'Saved ideas',
    framework: 'The 4P framework',
    navLabel: 'Workspace navigation',
    heading: 'Give your next idea a clearer direction.',
    subheading: 'Understand what’s new, weigh the risk, and find your next move.',
    steps: ['Context', 'Your idea', '4P diagnostic', 'Execution', 'Results'],
    contextTitle: 'First, a little context.',
    contextDesc: 'Tell us what you’re building. We’ll tailor the questions to you.',
    ideaTitle: 'Put your idea into words.',
    ideaDesc: 'A clear starting point makes a better assessment. Only a title is required.',
    rateTitle: 'Where does your idea break new ground?',
    rateDesc: 'Choose the closest answer. Small changes can make great businesses.',
    execTitle: 'What will it take to make it happen?',
    execDesc: 'Consider the assets you need, your ability to build, and the evidence of demand.',
    resultTitle: 'Your idea, in perspective.',
    resultDesc: 'Use this assessment to decide what to test next.',
    next: 'Continue',
    back: 'Back',
    profile: 'Your innovation profile',
    preview: 'LIVE PREVIEW',
    awaiting: 'Waiting for your first answer',
    profileHint: 'Your answers will reveal where the innovation is — across the four Ps.',
    provisional: 'Provisional · Complete all 12 questions',
    complete: '12 questions complete',
    progress: 'Assessment progress',
    answered: 'questions answered',
    draft: 'Draft',
    device: 'Saved on this device',
    start: 'New assessment',
    why: 'Why this matters',
    tip: 'An honest starting point',
    tipBody: 'Think about what exists today, not just what is new to you. There is no “best” score.',
    time: 'About 10 minutes',
    scale: 'From small change to entirely new',
    later: 'You can revisit any step.',
    titleError: 'Give your idea a title before continuing.',
    contextError: 'Choose an option for each question to continue.',
    questionError: 'Answer the three questions in this dimension to continue.',
    resultsError: 'Complete your idea title and the 12 diagnostic questions before saving.',
    optional: 'Optional',
    of: 'of',
    question: 'Question',
    showResults: 'View results',
    save: 'Save assessment',
    saveChanges: 'Save changes',
    viewing: 'Assessment',
    chart: '4P profile',
    matrix: 'Feasibility matrix',
    exportTitle: 'Export your assessment',
    exportHint: 'A Markdown summary of your current assessment and saved ideas.',
    download: 'Download summary',
    close: 'Close',
    exportEmpty: 'Answer a question or save an idea before exporting.',
    marketUnavailable: 'Claude connection required',
    marketBody:
      'The original market check runs inside Claude. This standalone workspace calculates your scores and guidance, but cannot verify your idea against the market.',
    frameworkIntro: 'Four ways an idea can be new.',
    frameworkDesc:
      'Asturlab uses Tidd & Bessant’s 4Ps to make innovation easier to discuss. Novelty and commercial success are different questions.',
    noIdeas: 'Make room for your next idea.',
    noIdeasBody: 'Save an assessment to compare its innovation, risk and feasibility with your other ideas.',
    samples: 'Explore sample ideas',
    sample: 'Sample',
    savedIntro: 'See the bigger picture.',
    savedDesc: 'Compare your ideas and find a balance between near-term improvements and bigger bets.',
    resetTitle: 'Start a new assessment?',
    resetBody: 'Your current draft will be replaced. Saved ideas will remain available.',
    cancel: 'Cancel',
    confirm: 'Start new',
    removeTitle: 'Delete this saved idea?',
    removeBody: 'This removes the idea from this device. Export your ideas first if you want a copy.',
    remove: 'Delete idea',
    savedToast: 'Assessment saved on this device.',
    removedToast: 'Idea deleted.',
    sampleToast: 'Six sample ideas added.',
    copied: 'Summary copied.',
    storageFail: 'Device storage is unavailable. Export your work before closing this page.',
    noExport: 'Nothing to export yet.',
    frameworkNote: 'A compass, not a verdict.',
    frameworkNoteBody:
      'Scores describe your assumptions. Validate them with customers, technical tests and market evidence.',
    dimension: 'DIMENSION',
    small: 'Small change',
    new: 'Entirely new',
    resultsIncomplete: 'Your assessment is still in progress.',
    resultsIncompleteBody: 'Complete the diagnostic to see a classification and suggested next steps.',
    resume: 'Continue assessment',
    current: 'Current idea',
    draftEvidence: 'Based on your answers',
    evidence: 'Feasibility inputs start at 50. Adjust them to reflect your evidence.',
    compareLegend: 'Select an idea to inspect its assessment.',
    overview: 'Overview',
    details: 'Strategic guidance',
    all: 'All ideas',
    optionalFit: 'Optional · 5 questions',
    fitHint: 'Answer all five questions for guidance on whether to build, partner or license.',
    open: 'Open assessment',
    status: 'Status',
    mixNote: 'The 70/20/10 split is a discussion guide, not a target for every portfolio.',
  },
  ar: {
    workspace: 'مساحة عمل الابتكار',
    assessment: 'التقييم',
    saved: 'الأفكار المحفوظة',
    framework: 'إطار الأبعاد الأربعة',
    navLabel: 'التنقل في مساحة العمل',
    heading: 'امنح فكرتك القادمة اتجاهًا أوضح.',
    subheading: 'افهم ما هو جديد، وازن المخاطر، وحدّد خطوتك التالية.',
    steps: ['السياق', 'فكرتك', 'الأبعاد الأربعة', 'التنفيذ', 'النتائج'],
    contextTitle: 'لنبدأ ببعض التفاصيل.',
    contextDesc: 'أخبرنا عمّا تبنيه لنكيّف الأسئلة مع سياقك.',
    ideaTitle: 'ضع فكرتك في كلمات.',
    ideaDesc: 'الوضوح في البداية يساعد على تقييم أفضل. العنوان وحده مطلوب.',
    rateTitle: 'أين تضيف فكرتك شيئًا جديدًا؟',
    rateDesc: 'اختر الإجابة الأقرب. التغييرات الصغيرة قد تصنع أعمالًا ناجحة.',
    execTitle: 'ما الذي تحتاجه لتحويلها إلى واقع؟',
    execDesc: 'فكّر في الموارد اللازمة والقدرة على البناء والأدلة على الطلب.',
    resultTitle: 'فكرتك، بصورة أوضح.',
    resultDesc: 'استخدم التقييم لتحديد ما ينبغي اختباره تاليًا.',
    next: 'متابعة',
    back: 'السابق',
    profile: 'ملف الابتكار لفكرتك',
    preview: 'معاينة مباشرة',
    awaiting: 'بانتظار إجابتك الأولى',
    profileHint: 'ستكشف إجاباتك عن مواضع الابتكار عبر الأبعاد الأربعة.',
    provisional: 'نتائج أولية · أكمل الأسئلة الاثني عشر',
    complete: 'اكتملت الأسئلة الاثنا عشر',
    progress: 'تقدّم التقييم',
    answered: 'سؤالًا تمت الإجابة عنها',
    draft: 'مسودة',
    device: 'محفوظ على هذا الجهاز',
    start: 'تقييم جديد',
    why: 'لماذا يهم ذلك',
    tip: 'نقطة بداية صادقة',
    tipBody: 'فكّر فيما هو موجود اليوم، لا فيما هو جديد عليك فقط. لا توجد درجة «مثالية».',
    time: 'حوالي ١٠ دقائق',
    scale: 'من تغيير بسيط إلى جديد كليًا',
    later: 'يمكنك العودة إلى أي خطوة.',
    titleError: 'أضف عنوانًا للفكرة قبل المتابعة.',
    contextError: 'اختر إجابة لكل سؤال للمتابعة.',
    questionError: 'أجب عن الأسئلة الثلاثة في هذا البعد للمتابعة.',
    resultsError: 'أكمل عنوان الفكرة وأسئلة التشخيص الاثني عشر قبل الحفظ.',
    optional: 'اختياري',
    of: 'من',
    question: 'السؤال',
    showResults: 'عرض النتائج',
    save: 'حفظ التقييم',
    saveChanges: 'حفظ التغييرات',
    viewing: 'التقييم',
    chart: 'ملف الأبعاد الأربعة',
    matrix: 'مصفوفة الجدوى',
    exportTitle: 'تصدير تقييمك',
    exportHint: 'ملخّص بصيغة Markdown لتقييمك الحالي وأفكارك المحفوظة.',
    download: 'تنزيل الملخّص',
    close: 'إغلاق',
    exportEmpty: 'أجب عن سؤال أو احفظ فكرة قبل التصدير.',
    marketUnavailable: 'يتطلب اتصالًا بـ Claude',
    marketBody:
      'يعمل فحص السوق الأصلي داخل Claude. تحسب مساحة العمل هذه درجاتك وإرشاداتك، لكنها لا تستطيع التحقق من الفكرة مقارنةً بالسوق.',
    frameworkIntro: 'أربع طرق يمكن للفكرة أن تكون بها جديدة.',
    frameworkDesc:
      'يستخدم أسطرلاب إطار تيد وبيسانت للأبعاد الأربعة لتسهيل نقاش الابتكار. الحداثة والنجاح التجاري سؤالان مختلفان.',
    noIdeas: 'مساحة لفكرتك القادمة.',
    noIdeasBody: 'احفظ تقييمًا لمقارنة ابتكاره ومخاطره وجدواه مع أفكارك الأخرى.',
    samples: 'استكشف أفكارًا نموذجية',
    sample: 'مثال',
    savedIntro: 'شاهد الصورة الكاملة.',
    savedDesc: 'قارن أفكارك ووازن بين تحسينات قريبة المدى ورهانات أكبر.',
    resetTitle: 'بدء تقييم جديد؟',
    resetBody: 'سيتم استبدال المسودة الحالية. ستبقى الأفكار المحفوظة متاحة.',
    cancel: 'إلغاء',
    confirm: 'ابدأ من جديد',
    removeTitle: 'حذف هذه الفكرة المحفوظة؟',
    removeBody: 'ستُزال الفكرة من هذا الجهاز. صدّر أفكارك أولًا إذا أردت نسخة.',
    remove: 'حذف الفكرة',
    savedToast: 'تم حفظ التقييم على هذا الجهاز.',
    removedToast: 'تم حذف الفكرة.',
    sampleToast: 'أُضيفت ست أفكار نموذجية.',
    copied: 'تم نسخ الملخّص.',
    storageFail: 'التخزين على الجهاز غير متاح. صدّر عملك قبل إغلاق الصفحة.',
    noExport: 'لا يوجد شيء لتصديره بعد.',
    frameworkNote: 'بوصلة، وليست حكمًا نهائيًا.',
    frameworkNoteBody: 'تصف الدرجات افتراضاتك. تحقّق منها مع العملاء والاختبارات التقنية وأدلة السوق.',
    dimension: 'البعد',
    small: 'تغيير بسيط',
    new: 'جديد كليًا',
    resultsIncomplete: 'تقييمك ما زال قيد الإكمال.',
    resultsIncompleteBody: 'أكمل التشخيص لرؤية التصنيف والخطوات التالية المقترحة.',
    resume: 'متابعة التقييم',
    current: 'الفكرة الحالية',
    draftEvidence: 'بناءً على إجاباتك',
    evidence: 'تبدأ مدخلات الجدوى عند ٥٠. عدّلها لتعكس الأدلة المتاحة لديك.',
    compareLegend: 'اختر فكرة للاطلاع على تقييمها.',
    overview: 'نظرة عامة',
    details: 'إرشادات استراتيجية',
    all: 'كل الأفكار',
    optionalFit: 'اختياري · ٥ أسئلة',
    fitHint: 'أجب عن الأسئلة الخمسة للحصول على إرشادات حول البناء أو الشراكة أو الترخيص.',
    open: 'فتح التقييم',
    status: 'الحالة',
    mixNote: 'تقسيم ٧٠/٢٠/١٠ دليل للنقاش، وليس هدفًا لكل محفظة.',
  },
};

function Button({ children, icon: Icon, variant = 'secondary', className = '', ...props }) {
  return (
    <button className={`btn ${variant} ${className}`} {...props}>
      {Icon && <Icon size={17} aria-hidden="true" />}
      {children}
    </button>
  );
}
function Modal({ title, onClose, children, wide = false, closeLabel }) {
  const ref = useRef();
  useEffect(() => {
    const previous = document.activeElement;
    ref.current.showModal();
    return () => {
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`modal ${wide ? 'wide' : ''}`}
      aria-labelledby="modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="modal-head">
        <h2 id="modal-title">{title}</h2>
        <button className="icon-btn" aria-label={closeLabel} onClick={onClose}>
          <X size={21} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function Question({ id, q, value, onChange, number, C, U }) {
  return (
    <fieldset className="question" id={`question-${id}`}>
      <legend>
        <span className="question-num">{String(number).padStart(2, '0')}</span>
        {q.t}
      </legend>
      {q.p && <p className="question-p">{q.p}</p>}
      <div className="answers">
        {q.o.map((text, i) => (
          <label key={i} className={`answer ${value === i ? 'selected' : ''}`}>
            <input type="radio" name={id} value={i} checked={value === i} onChange={() => onChange(id, i)} />
            <span className="answer-number">{i + 1}</span>
            <span>{text}</span>
            <span className="radio-dot">{value === i && <Check size={12} strokeWidth={3} />}</span>
          </label>
        ))}
      </div>
      {(q.why || q.ex) && (
        <details className="question-help">
          <summary>
            <CircleHelp size={15} />
            {C.why}
            <ChevronDown size={14} />
          </summary>
          <div>
            {q.why && <p>{q.why}</p>}
            {q.ex && (
              <p>
                <strong>{U.exLabel}: </strong>
                {q.ex}
              </p>
            )}
          </div>
        </details>
      )}
    </fieldset>
  );
}
function Radar({ series = [], T, empty = false }) {
  const points = (values, size = 110) =>
    values
      .map((v, i) => {
        const a = ((i * 90 - 90) * Math.PI) / 180;
        return `${180 + (Math.cos(a) * size * v) / 100},${150 + (Math.sin(a) * size * v) / 100}`;
      })
      .join(' ');
  return (
    <svg viewBox="0 0 360 310" className="radar-svg" role="img" aria-label={T.ui.tabRadar}>
      <title>{T.ui.tabRadar}</title>
      <desc>
        {empty
          ? T.ui.start
          : series
              .map(
                (s) =>
                  `${s.title}: ${DIMS.map((d) => `${T.dims[d.key].label} ${r0(s.s[d.key])}`).join(', ')}`,
              )
              .join('; ')}
      </desc>
      {[100, 75, 50, 25].map((n) => (
        <polygon
          key={n}
          points={points([n, n, n, n])}
          fill={n === 50 ? 'var(--chart-band)' : 'none'}
          stroke="var(--chart-grid)"
          strokeDasharray={n === 100 ? undefined : '3 4'}
        />
      ))}
      {DIMS.map((d, i) => {
        const a = ((i * 90 - 90) * Math.PI) / 180;
        return (
          <line
            key={d.key}
            x1="180"
            y1="150"
            x2={180 + Math.cos(a) * 110}
            y2={150 + Math.sin(a) * 110}
            stroke="var(--chart-grid)"
          />
        );
      })}
      {[25, 50, 75, 100].map((n) => (
        <text key={n} x="185" y={148 - n * 1.1} className="radar-scale">
          {n}
        </text>
      ))}
      {!empty &&
        series.map((item, i) => (
          <g key={item.id || i}>
            <polygon
              points={points(DIMS.map((d) => item.s[d.key]))}
              fill={item.color || '#163a5f'}
              fillOpacity={series.length > 1 ? 0.08 : 0.13}
              stroke={item.color || '#163a5f'}
              strokeWidth="2.2"
            />
            {DIMS.map((d, k) => {
              const a = ((k * 90 - 90) * Math.PI) / 180;
              return (
                <circle
                  key={d.key}
                  cx={180 + (Math.cos(a) * 110 * item.s[d.key]) / 100}
                  cy={150 + (Math.sin(a) * 110 * item.s[d.key]) / 100}
                  r="3.5"
                  fill={item.color || '#163a5f'}
                  stroke="white"
                  strokeWidth="1.5"
                />
              );
            })}
          </g>
        ))}
      {empty && <circle cx="180" cy="150" r="4" fill="var(--chart-empty)" />}
      <text x="180" y="19" textAnchor="middle" className="radar-label">
        {T.dims.product.label}
      </text>
      <text x="354" y="154" textAnchor="end" className="radar-label">
        {T.dims.process.label}
      </text>
      <text x="180" y="291" textAnchor="middle" className="radar-label">
        {T.dims.position.label}
      </text>
      <text x="6" y="154" textAnchor="start" className="radar-label">
        {T.dims.paradigm.label}
      </text>
    </svg>
  );
}
function Matrix({ series, T }) {
  return (
    <svg className="matrix-svg" viewBox="0 0 520 360" role="img" aria-label={T.ui.tabMatrix}>
      <title>{T.ui.tabMatrix}</title>
      <desc>
        {series
          .map(
            (i) =>
              `${i.title}: ${T.ui.ease} ${r0(i.s.ease)}, ${T.ui.impact} ${r0(i.s.impact)}, ${T.ui.risk} ${r0(i.s.risk)}`,
          )
          .join('; ')}
      </desc>
      <rect x="58" y="22" width="216" height="140" fill="#fff5dc" />
      <rect x="274" y="22" width="216" height="140" fill="#edf3fa" />
      <rect x="58" y="162" width="216" height="140" fill="#f4f5f7" />
      <rect x="274" y="162" width="216" height="140" fill="#eef1f6" />
      <path d="M58 22V302H490M58 162H490M274 22V302" fill="none" stroke="#9cacc1" strokeDasharray="4 4" />
      {[0, 25, 50, 75, 100].map((n) => (
        <g key={n}>
          <text x={58 + n * 4.32} y="322" textAnchor="middle" className="axis-label">
            {n}
          </text>
          <text x="44" y={307 - n * 2.8} textAnchor="end" className="axis-label">
            {n}
          </text>
        </g>
      ))}
      {[
        ['Bet', 78, 46],
        ['Accelerate', 294, 46],
        ['Rethink', 78, 283],
        ['Quick', 294, 283],
      ].map(([k, x, y]) => (
        <text x={x} y={y} key={k} className="zone-label">
          {T.zones[k].name}
        </text>
      ))}
      {series.map((i, k) => (
        <g key={i.id || k}>
          <circle
            cx={58 + i.s.ease * 4.32}
            cy={302 - i.s.impact * 2.8}
            r={8 + i.s.risk * 0.07}
            fill={i.color || '#163a5f'}
            fillOpacity=".8"
            stroke="white"
            strokeWidth="2"
          >
            <title>
              {i.title} · {T.ui.risk}: {r0(i.s.risk)}
            </title>
          </circle>
          <text
            x={58 + i.s.ease * 4.32}
            y={306 - i.s.impact * 2.8}
            textAnchor="middle"
            fill="white"
            fontSize="11"
            fontWeight="700"
          >
            {k + 1}
          </text>
        </g>
      ))}
      <text x="274" y="350" textAnchor="middle" className="axis-label">
        {T.ui.ease} →
      </text>
      <text transform="translate(15 162) rotate(-90)" textAnchor="middle" className="axis-label">
        {T.ui.impact} →
      </text>
    </svg>
  );
}
function Profile({ draft, s, T, C }) {
  return (
    <aside className="profile-column">
      <section className="card profile-card">
        <div className="panel-eyebrow">
          <span>{C.preview}</span>
          <Orbit size={17} />
        </div>
        <h2>{C.profile}</h2>
        <Radar T={T} empty={!s.answered} series={[{ title: draft.title || C.current, s }]} />
        <div className="dim-values">
          {DIMS.map((d, i) => (
            <div key={d.key}>
              <span>
                <i style={{ background: dimColors[i] }} />
                {T.dims[d.key].label}
              </span>
              <strong>
                {QIDS.filter((q) => q.startsWith(d.key)).some((q) => draft.answers[q] != null)
                  ? r0(s[d.key])
                  : '—'}
              </strong>
            </div>
          ))}
        </div>
        <div className="profile-foot">
          <Compass size={18} />
          <p>{!s.answered ? C.profileHint : s.answered < 12 ? C.provisional : C.complete}</p>
        </div>
      </section>
      <section className="tip-card">
        <span className="tip-icon">
          <Lightbulb size={21} />
        </span>
        <div>
          <h3>{C.tip}</h3>
          <p>{C.tipBody}</p>
        </div>
      </section>
      <div className="privacy-note">
        <ShieldCheck size={16} />
        {C.device}
      </div>
    </aside>
  );
}
function Context({ draft, patch, T, C }) {
  const U = T.ui;
  const group = (key, label, opts, large = false) => (
    <fieldset className={`choice-group ${large ? 'large' : ''}`} key={key}>
      <legend>{label}</legend>
      <div className={`choices ${large ? 'two' : 'three'}`}>
        {opts.map(([k, title, desc, Icon]) => (
          <label key={k} className={`choice ${draft[key] === k ? 'selected' : ''}`}>
            <input type="radio" name={key} checked={draft[key] === k} onChange={() => patch({ [key]: k })} />
            {Icon && (
              <span className="choice-icon">
                <Icon size={22} />
              </span>
            )}
            <span className="choice-copy">
              <strong>{title}</strong>
              {large && <span>{desc}</span>}
            </span>
            <span className="radio-dot">{draft[key] === k && <Check size={12} strokeWidth={3} />}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
  const opts = (a, b, ia, ib) => [
    [a, ...U.opt[a], ia],
    [b, ...U.opt[b], ib],
    ['both', ...U.opt.both, Layers3],
  ];
  return (
    <>
      <div className="section-heading">
        <span className="section-symbol">
          <Compass size={22} />
        </span>
        <div>
          <h2>{C.contextTitle}</h2>
          <p>{C.contextDesc}</p>
        </div>
      </div>
      {group(
        'ctx',
        U.qCtx,
        [
          ['startup', U.ctxStartupTitle, U.ctxStartupDesc, Rocket],
          ['org', U.ctxOrgTitle, U.ctxOrgDesc, Building2],
        ],
        true,
      )}
      {group('offer', U.qOffer, opts('product', 'service', Package, Handshake))}
      {group('market', U.qMarket, opts('b2b', 'b2c', BriefcaseBusiness, Users))}
      {group('form', U.qForm, opts('tech', 'physical', Laptop, Box))}
    </>
  );
}
function IdeaForm({ draft, patch, T, C, error }) {
  const U = T.ui,
    founder = isS(draft.ctx);
  const field = (key, label, placeholder, wide = false, multi = false) => (
    <div className={`field ${wide ? 'span-two' : ''}`} key={key}>
      <label htmlFor={`idea-${key}`}>
        {label}
        {key === 'title' ? <span className="required"> *</span> : <small>{C.optional}</small>}
      </label>
      {multi ? (
        <textarea
          id={`idea-${key}`}
          value={draft[key] || ''}
          placeholder={placeholder}
          onChange={(e) => patch({ [key]: e.target.value })}
          rows="4"
        />
      ) : (
        <input
          id={`idea-${key}`}
          value={draft[key] || ''}
          placeholder={placeholder}
          onChange={(e) => patch({ [key]: e.target.value })}
          required={key === 'title'}
          aria-invalid={key === 'title' && !!error}
          aria-describedby={key === 'title' && error ? 'idea-title-error' : undefined}
        />
      )}{' '}
      {key === 'title' && error && (
        <p id="idea-title-error" className="inline-error">
          {error}
        </p>
      )}
    </div>
  );
  return (
    <>
      <div className="section-heading">
        <span className="section-symbol">
          <Lightbulb size={22} />
        </span>
        <div>
          <h2>{C.ideaTitle}</h2>
          <p>{C.ideaDesc}</p>
        </div>
      </div>
      <div className="form-grid">
        {field('title', U.title, founder ? U.titlePhS : U.titlePh, true)}
        {field('desc', U.desc, U.descPh, true, true)}
        {field('unit', founder ? U.unitS : U.unit, founder ? U.unitPhS : U.unitPh)}
        {field('industry', U.industry, U.industryPh)}
        {field('competitors', U.competitors, U.competitorsPh, true)}
        <p className="field-hint span-two">
          {T.dir === 'rtl'
            ? 'اذكر المنافسين المباشرين والطرق الأخرى التي يستخدمها العملاء لحل المشكلة اليوم.'
            : 'Include direct competitors and other ways customers solve the same problem today.'}
        </p>
      </div>
    </>
  );
}
function Results({ draft, s, T, C, setStep, patch, lang }) {
  const [chart, setChart] = useState('radar');
  if (s.answered < 12)
    return (
      <section className="card empty-state">
        <Compass size={36} />
        <h2>{C.resultsIncomplete}</h2>
        <p>{C.resultsIncompleteBody}</p>
        <Button variant="primary" onClick={() => setStep(2)}>
          {C.resume}
          <ArrowRight size={17} />
        </Button>
      </section>
    );
  const U = T.ui,
    a = buildAdvice(s, T, draft.ctx, draft),
    f = s.fit;
  return (
    <>
      <section className="result-banner">
        <div>
          <div className="eyebrow">{U.archetype}</div>
          <h2>{a.name}</h2>
          <p>{a.blurb}</p>
        </div>
        <span className="result-emblem">
          <Compass size={46} strokeWidth={1.3} />
        </span>
      </section>
      <div className="metrics">
        {[
          [U.cii, s.cii, T.scale[bandIdx(s.cii)], Compass],
          [U.risk, s.risk, T.riskWords[s.risk < 30 ? 0 : s.risk < 55 ? 1 : s.risk < 75 ? 2 : 3], ShieldCheck],
          [U.ease, s.ease, T.zones[s.zone].name, Gauge],
        ].map(([label, value, sub, Icon]) => (
          <section className="card metric" key={label}>
            <div>
              <span>{label}</span>
              <Icon size={18} />
            </div>
            <strong>
              {r0(value)}
              <small>/100</small>
            </strong>
            <p>{sub}</p>
          </section>
        ))}
      </div>
      <section className="card result-chart">
        <div className="card-heading">
          <h2>{C.overview}</h2>
          <div className="segmented">
            <button aria-pressed={chart === 'radar'} onClick={() => setChart('radar')}>
              {C.chart}
            </button>
            <button aria-pressed={chart === 'matrix'} onClick={() => setChart('matrix')}>
              {C.matrix}
            </button>
          </div>
        </div>
        {chart === 'radar' ? (
          <div className="result-radar">
            <Radar series={[{ s, title: draft.title }]} T={T} />
            <div className="result-dimensions">
              {DIMS.map((d, i) => {
                const Icon = icons[d.key];
                return (
                  <div key={d.key}>
                    <span style={{ color: dimColors[i] }}>
                      <Icon size={19} />
                      {T.dims[d.key].label}
                    </span>
                    <strong>{r0(s[d.key])}</strong>
                    <p>{T.dims[d.key].hint}</p>
                    <div className="mini-track">
                      <i style={{ width: `${s[d.key]}%`, background: dimColors[i] }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <Matrix series={[{ title: draft.title, s }]} T={T} />
        )}
      </section>
      <section className="card guidance">
        <h2>{C.details}</h2>
        <div className="guidance-grid">
          {[
            [Wallet, U.funding, a.funding],
            [Network, isS(draft.ctx) ? U.unitStructS : U.unitStruct, a.unit],
            [Ruler, U.measure, a.measure],
            [AlertTriangle, U.failure, a.risks.join(' ')],
          ].map(([Icon, title, body]) => (
            <div key={title}>
              <Icon size={20} />
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          ))}
        </div>
        <div className="next-move">
          <Flag size={21} />
          <div>
            <h3>{U.next}</h3>
            <p>{a.next}</p>
          </div>
        </div>
        {a.fit.length > 0 && (
          <details className="more-details">
            <summary>{U.fitTitle}</summary>
            {a.fit.map((text) => (
              <p key={text}>{text}</p>
            ))}
          </details>
        )}
      </section>
      <section className="card pursue">
        <h2>{T.assets.pursueTitle}</h2>
        {f ? (
          <>
            <h3>{T.assets.levels[f.level]}</h3>
            <p>{T.assets.reasons[f.key]}</p>
            <div className="route-row">
              {['build', 'partner', 'license'].map((route) => (
                <span key={route} className={route === f.route ? 'active' : ''}>
                  {route === f.route && <Check size={15} />} {T.assets.routes[route]}
                </span>
              ))}
            </div>
            <p>
              {T.assets.capture}: <strong>{r0(f.capture)}/100</strong>
            </p>
            {f.stage && <p>{f.stage === 'early' ? T.assets.stageEarly : T.assets.stageLate}</p>}
            <small>{T.assets.teece}</small>
          </>
        ) : (
          <>
            <p>{C.fitHint}</p>
            <Button onClick={() => setStep(3)}>
              {T.assets.label}
              <ArrowRight size={16} />
            </Button>
          </>
        )}
      </section>
      <MarketReview draft={draft} score={s} T={T} language={lang} patch={patch} editIdea={() => setStep(1)} />
    </>
  );
}

function App() {
  const stored = useMemo(loadStore, []);
  const [lang, setLang] = useState(stored.lang === 'ar' ? 'ar' : 'en');
  const [ideas, setIdeas] = useState(Array.isArray(stored.ideas) ? stored.ideas : []);
  const [draft, setDraft] = useState(() =>
    stored.draft?.answers ? { ...emptyDraft(), ...stored.draft } : emptyDraft(),
  );
  const [page, setPage] = useState('assessment');
  const [step, setStep] = useState(0);
  const [dimension, setDimension] = useState(0);
  const [asset, setAsset] = useState(null);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState('');
  const [storageError, setStorageError] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [compare, setCompare] = useState('radar');
  const contentRef = useRef();
  const sidebarRef = useRef();
  const menuRef = useRef();
  const T = I18N[lang],
    U = T.ui,
    C = copy[lang],
    s = useMemo(() => evaluate(draft), [draft]);
  const list = useMemo(
    () => ideas.map((i, index) => ({ ...i, color: PALETTE[index % PALETTE.length], s: evaluate(i) })),
    [ideas],
  );
  const ins = useMemo(() => insights(list, T), [list, T]);
  const patch = (values) => setDraft((d) => ({ ...d, ...values, useCheck: values.useCheck ?? false }));
  const navigate = (p) => {
    setPage(p);
    setMobileNav(false);
    setError('');
  };
  useEffect(() => {
    if (!mobileNav) return;
    const previous = document.activeElement;
    sidebarRef.current?.querySelector('a')?.focus();
    const closeOnEscape = (e) => {
      if (e.key === 'Escape') {
        setMobileNav(false);
        menuRef.current?.focus();
      }
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      if (previous?.isConnected) previous.focus();
    };
  }, [mobileNav]);
  const moveStep = (n) => {
    setStep(n);
    setError('');
  };
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = T.dir;
  }, [lang, T.dir]);
  useEffect(() => {
    try {
      localStorage.setItem('asturlab4p.redesign.v1', JSON.stringify({ ideas, lang, draft }));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [ideas, lang, draft]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(''), 3500);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  useEffect(() => {
    contentRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [page, step, dimension]);
  const onAnswer = (id, i) =>
    setDraft((d) => ({ ...d, answers: { ...d.answers, [id]: i }, useCheck: false }));
  const forward = () => {
    if (step === 0 && (!draft.ctx || !draft.offer || !draft.market || !draft.form)) {
      setError(C.contextError);
      return;
    }
    if (step === 1 && !draft.title.trim()) {
      setError(C.titleError);
      document.getElementById('idea-title')?.focus();
      return;
    }
    if (step === 2) {
      const key = DIMS[dimension].key;
      const missing = [0, 1, 2].find((k) => draft.answers[`${key}${k}`] == null);
      if (missing != null) {
        setError(C.questionError);
        document.querySelector(`#question-${key}${missing} input`)?.focus();
        return;
      }
      if (dimension < 3) {
        setDimension(dimension + 1);
        setError('');
        window.scrollTo({ top: 0 });
        return;
      }
    }
    moveStep(Math.min(4, step + 1));
  };
  const save = () => {
    if (!draft.title.trim() || s.answered !== 12) {
      setError(C.resultsError);
      return;
    }
    const entry = { ...draft, id: draft.id || uid(), color: draft.color || nextColor(ideas) };
    setIdeas((xs) =>
      xs.some((i) => i.id === entry.id) ? xs.map((i) => (i.id === entry.id ? entry : i)) : [...xs, entry],
    );
    setDraft(entry);
    setToast(C.savedToast);
  };
  const reset = () => {
    setDraft(emptyDraft(draft.ctx));
    setStep(0);
    setDimension(0);
    setAsset(null);
    navigate('assessment');
    setModal(null);
  };
  const requestReset = () => (draft.title || s.answered ? setModal({ type: 'reset' }) : reset());
  const loadSamples = () => {
    setIdeas((xs) => {
      const out = [...xs];
      SAMPLE_DATA.forEach(([ans, feas, adopt, ctx], k) => {
        if (out.some((i) => i.sampleIndex === k)) return;
        out.push({
          ...emptyDraft(ctx || 'org'),
          id: uid(),
          sampleIndex: k,
          title: T.samples[k][0],
          unit: T.samples[k][1],
          industry: T.samples[k][2],
          answers: Object.fromEntries(QIDS.map((q, j) => [q, ans[j]])),
          feas,
          adopt,
          assets: SAMPLE_ASSETS[k],
          color: nextColor(out),
        });
      });
      return out;
    });
    setToast(C.sampleToast);
  };
  const openIdea = (idea) => {
    setDraft({ ...emptyDraft(idea.ctx), ...idea, answers: { ...idea.answers } });
    navigate('assessment');
    moveStep(4);
  };
  const exportText = () => {
    const current = s.answered === 12 ? { ...draft, s } : null;
    const exportList = current ? [current, ...list.filter((i) => i.id !== draft.id)] : list;
    let text = exportMarkdown(exportList, null, T);
    if (s.answered > 0 && s.answered < 12) {
      text +=
        '\n---\n\n## ' +
        C.current +
        ': ' +
        (draft.title || U.untitled) +
        '\n\n' +
        C.provisional +
        '\n\n' +
        s.answered +
        ' / 12 ' +
        C.answered +
        '\n\n' +
        DIMS.map(
          (d) =>
            '- ' +
            T.dims[d.key].label +
            ': ' +
            (QIDS.filter((q) => q.startsWith(d.key)).some((q) => draft.answers[q] != null)
              ? r0(s[d.key])
              : '—'),
        ).join('\n') +
        '\n';
    }
    return text;
  };
  const doExport = () => {
    if (!list.length && !s.answered) {
      setToast(C.noExport);
      return;
    }
    setModal({ type: 'export', text: exportText() });
  };
  const download = () => {
    const blob = new Blob([modal.text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'asturlab-4p-summary.md';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const title =
    page === 'saved'
      ? C.savedIntro
      : page === 'framework'
        ? C.frameworkIntro
        : step === 4
          ? draft.title || C.resultTitle
          : C.heading;
  const subtitle =
    page === 'saved'
      ? C.savedDesc
      : page === 'framework'
        ? C.frameworkDesc
        : step === 4
          ? C.resultDesc
          : C.subheading;
  return (
    <div className="app">
      <a className="skip-link" href="#main-content">
        {C.assessment}
      </a>
      {mobileNav && <button className="nav-scrim" onClick={() => setMobileNav(false)} aria-label={C.close} />}
      <aside ref={sidebarRef} className={`sidebar ${mobileNav ? 'is-open' : ''}`}>
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            navigate('assessment');
          }}
        >
          <span className="brand-mark">
            <Compass size={29} strokeWidth={1.35} />
          </span>
          <span>
            <strong>
              asturlab<span className="brand-4p">4P</span>
            </strong>
            <small>أسطرلاب</small>
          </span>
        </a>
        <div className="sidebar-label">{C.workspace}</div>
        <nav aria-label={C.navLabel}>
          {[
            [LayoutDashboard, 'assessment', C.assessment],
            [FolderOpen, 'saved', C.saved],
            [BookOpen, 'framework', C.framework],
          ].map(([Icon, key, label]) => (
            <button
              key={key}
              className={page === key ? 'active' : ''}
              aria-current={page === key ? 'page' : undefined}
              onClick={() => navigate(key)}
            >
              <Icon size={19} />
              <span>{label}</span>
              {key === 'saved' && <span className="nav-count">{ideas.length}</span>}
            </button>
          ))}
        </nav>
        <button className="new-idea" onClick={requestReset}>
          <Plus size={18} />
          {C.start}
        </button>
        <div className="sidebar-bottom">
          <div className="sidebar-progress">
            <div>
              <span>{C.progress}</span>
              <strong>{r0((s.answered / 12) * 100)}%</strong>
            </div>
            <div className="progress-track">
              <span style={{ width: `${(s.answered / 12) * 100}%` }} />
            </div>
            <small>
              {s.answered} / 12 {C.answered}
            </small>
          </div>
          <div className="sidebar-foot">
            <span className="tiny-compass">
              <Compass size={17} />
            </span>
            <span>
              Tidd & Bessant<span>4P Innovation Framework</span>
            </span>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              ref={menuRef}
              className="icon-btn mobile-menu"
              aria-label={C.navLabel}
              onClick={() => setMobileNav(true)}
            >
              <Menu size={21} />
            </button>
            <span className="breadcrumb-home">
              <Layers3 size={17} />
              <span>Asturlab</span>
            </span>
            <ChevronRight size={14} />
            <strong>{page === 'saved' ? C.saved : page === 'framework' ? C.framework : C.assessment}</strong>
          </div>
          <div className="top-actions">
            <div className="language" role="group" aria-label={U.langLabel}>
              <button aria-pressed={lang === 'en'} onClick={() => setLang('en')}>
                EN
              </button>
              <button aria-pressed={lang === 'ar'} onClick={() => setLang('ar')}>
                ع
              </button>
            </div>
            <span className="top-separator" />
            <Button icon={Download} onClick={doExport}>
              {U.export}
            </Button>
          </div>
        </header>
        <main
          id="main-content"
          className={`workspace ${page === 'assessment' && step < 4 ? 'assessment-layout' : ''}`}
          ref={contentRef}
          tabIndex="-1"
        >
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                {page === 'assessment' ? C.viewing : page === 'saved' ? C.all : C.framework}
              </div>
              <h1>{title}</h1>
              <p>{subtitle}</p>
            </div>
            {page === 'assessment' && (
              <span className={`badge ${s.answered === 12 ? 'green' : ''}`}>
                {s.answered === 12 ? <Check size={13} /> : <span className="draft-dot" />}
                {s.answered === 12 ? C.complete : C.draft}
              </span>
            )}
          </div>
          {storageError && (
            <p role="alert" className="error">
              {C.storageFail}
            </p>
          )}
          {page === 'assessment' && (
            <>
              <nav className="steps" aria-label={C.progress}>
                {C.steps.map((label, i) => {
                  const done = [
                    !!(draft.ctx && draft.offer && draft.market && draft.form),
                    !!draft.title.trim(),
                    s.answered === 12,
                    step === 4,
                    s.answered === 12,
                  ][i];
                  return (
                    <button
                      key={label}
                      className={`${step === i ? 'current' : ''} ${done && step !== i ? 'past' : ''}`}
                      aria-current={step === i ? 'step' : undefined}
                      onClick={() => moveStep(i)}
                    >
                      <span>{done && step !== i ? <Check size={14} /> : String(i + 1).padStart(2, '0')}</span>
                      <strong>{label}</strong>
                      {i < 4 && <ChevronRight size={14} className="step-chevron" />}
                    </button>
                  );
                })}
              </nav>
              {step < 4 ? (
                <div className="assessment-columns">
                  <section className="card form-card">
                    {step === 0 && <Context draft={draft} patch={patch} T={T} C={C} />}{' '}
                    {step === 1 && <IdeaForm draft={draft} patch={patch} T={T} C={C} error={error} />}
                    {step === 2 && (
                      <>
                        <div className="section-heading">
                          <div>
                            <h2>{C.rateTitle}</h2>
                            <p>{C.rateDesc}</p>
                          </div>
                        </div>
                        <div className="dimension-tabs" role="group" aria-label={U.step3}>
                          {DIMS.map((d, i) => {
                            const Icon = icons[d.key];
                            const done = [0, 1, 2].filter(
                              (k) => draft.answers[`${d.key}${k}`] != null,
                            ).length;
                            return (
                              <button
                                key={d.key}
                                style={{
                                  '--dimension-color': dimColors[i],
                                  '--dimension-surface': dimSurfaces[i],
                                }}
                                aria-pressed={dimension === i}
                                onClick={() => {
                                  setDimension(i);
                                  setError('');
                                }}
                              >
                                <Icon size={18} />
                                <span>{T.dims[d.key].label}</span>
                                <small>{done === 3 ? <Check size={13} /> : done + '/3'}</small>
                              </button>
                            );
                          })}
                        </div>
                        <div
                          className="dimension-intro"
                          style={{
                            '--dimension-color': dimColors[dimension],
                            '--dimension-surface': dimSurfaces[dimension],
                          }}
                        >
                          <div className="eyebrow">
                            {C.dimension} {dimension + 1} / 4
                          </div>
                          <h3>{T.dims[DIMS[dimension].key].hint}</h3>
                          <p>{T.dims[DIMS[dimension].key].about}</p>
                        </div>
                        {[0, 1, 2].map((k) => (
                          <Question
                            key={DIMS[dimension].key + k}
                            id={DIMS[dimension].key + k}
                            number={k + 1}
                            q={qText(T, DIMS[dimension].key, k, draft.ctx)}
                            value={draft.answers[DIMS[dimension].key + k]}
                            onChange={onAnswer}
                            C={C}
                            U={U}
                          />
                        ))}
                      </>
                    )}
                    {step === 3 && (
                      <>
                        <div className="section-heading">
                          <div>
                            <h2>{C.execTitle}</h2>
                            <p>{C.execDesc}</p>
                          </div>
                        </div>
                        <div className="subsection-head">
                          <h3>{T.assets.label}</h3>
                          <span className="badge">{C.optionalFit}</span>
                        </div>
                        <p className="muted">{T.assets.about}</p>
                        <fieldset className="needs">
                          <legend>{T.assets.needs.t}</legend>
                          <div>
                            {ASSET_NEEDS.map((k) => (
                              <label key={k}>
                                <input
                                  type="checkbox"
                                  checked={draft.assets.needs.includes(k)}
                                  onChange={(e) =>
                                    patch({
                                      assets: {
                                        ...draft.assets,
                                        needs: e.target.checked
                                          ? [...draft.assets.needs, k]
                                          : draft.assets.needs.filter((n) => n !== k),
                                      },
                                    })
                                  }
                                />
                                {T.assets.needs.o[k]}
                              </label>
                            ))}
                          </div>
                        </fieldset>
                        <div className="asset-questions">
                          {ASSET_Q.map(([id], i) => (
                            <div className="asset-question" key={id}>
                              <button
                                className="asset-toggle"
                                aria-expanded={asset === id}
                                onClick={() => setAsset(asset === id ? null : id)}
                              >
                                <span className={`asset-number ${draft.assets[id] != null ? 'done' : ''}`}>
                                  {draft.assets[id] != null ? <Check size={14} /> : i + 1}
                                </span>
                                <span>{assetText(T, id, draft.ctx).t}</span>
                                <ChevronDown size={17} />
                              </button>
                              {asset === id && (
                                <Question
                                  id={`asset-${id}`}
                                  number={i + 1}
                                  q={assetText(T, id, draft.ctx)}
                                  value={draft.assets[id]}
                                  C={C}
                                  U={U}
                                  onChange={(_, v) => patch({ assets: { ...draft.assets, [id]: v } })}
                                />
                              )}
                            </div>
                          ))}
                        </div>
                        <div className="subsection-head">
                          <h3>{U.feasSection}</h3>
                        </div>
                        <p className="muted">{C.evidence}</p>
                        {['feas', 'adopt'].map((key) => {
                          const cfg = {
                            ...T.sliders[key],
                            ...(isS(draft.ctx) ? T.startup.sliders[key] : {}),
                          };
                          return (
                            <div className="slider-field" key={key}>
                              <label htmlFor={`slider-${key}`}>
                                {cfg.t}
                                <output>
                                  {draft[key]}
                                  <small>/100</small>
                                </output>
                              </label>
                              <input
                                type="range"
                                id={`slider-${key}`}
                                min="0"
                                max="100"
                                value={draft[key]}
                                onChange={(e) => patch({ [key]: Number(e.target.value) })}
                              />
                              <div className="range-labels">
                                <span>{cfg.lo}</span>
                                <span>{cfg.hi}</span>
                              </div>
                              <p>{cfg.bands[bandIdx(draft[key])]}</p>
                            </div>
                          );
                        })}
                      </>
                    )}
                    <div className="form-footer">
                      {error && step !== 1 && (
                        <p className="error" role="alert">
                          {error}
                        </p>
                      )}
                      <div>
                        {step === 0 ? (
                          <span className="time-note">
                            <Clock3 size={16} />
                            {C.time}
                          </span>
                        ) : (
                          <Button
                            icon={ArrowLeft}
                            onClick={() => {
                              if (step === 2 && dimension > 0) setDimension(dimension - 1);
                              else moveStep(step - 1);
                              setError('');
                            }}
                          >
                            {C.back}
                          </Button>
                        )}
                        <Button variant="primary" onClick={forward}>
                          {step === 3 ? C.showResults : C.next}
                          <ArrowRight size={17} />
                        </Button>
                      </div>
                      <p>{C.later}</p>
                    </div>
                  </section>
                  <Profile draft={draft} s={s} T={T} C={C} />
                </div>
              ) : (
                <div className="results-wrap">
                  <Results draft={draft} s={s} T={T} C={C} setStep={moveStep} patch={patch} lang={lang} />
                  {error && (
                    <p role="alert" className="error">
                      {error}
                    </p>
                  )}
                  <div className="result-actions">
                    <Button icon={ArrowLeft} onClick={() => moveStep(3)}>
                      {C.back}
                    </Button>
                    <Button icon={Check} variant="primary" onClick={save}>
                      {draft.id ? C.saveChanges : C.save}
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
          {page === 'framework' && (
            <>
              <div className="framework-grid">
                {DIMS.map((d, i) => {
                  const Icon = icons[d.key];
                  return (
                    <section
                      className="card framework-card"
                      key={d.key}
                      style={{ '--dimension-color': dimColors[i], '--dimension-surface': dimSurfaces[i] }}
                    >
                      <div className="framework-top">
                        <span style={{ color: dimColors[i] }}>
                          <Icon size={27} />
                        </span>
                        <small>0{i + 1}</small>
                      </div>
                      <h2>{T.dims[d.key].label}</h2>
                      <h3>{T.dims[d.key].hint}</h3>
                      <p>{T.dims[d.key].about}</p>
                      <div className="weight">
                        {r0(d.weight * 100)}%<span>{U.cii}</span>
                      </div>
                    </section>
                  );
                })}
              </div>
              <section className="framework-note">
                <Compass size={31} />
                <div>
                  <h2>{C.frameworkNote}</h2>
                  <p>{C.frameworkNoteBody}</p>
                </div>
              </section>
              <section className="card method">
                <h2>{U.method}</h2>
                <ol>
                  {U.methodItems.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ol>
              </section>
            </>
          )}
          {page === 'saved' &&
            (!list.length ? (
              <section className="card empty-state">
                <span className="empty-icon">
                  <FolderOpen size={38} strokeWidth={1.3} />
                </span>
                <h2>{C.noIdeas}</h2>
                <p>{C.noIdeasBody}</p>
                <div>
                  <Button variant="primary" icon={Plus} onClick={requestReset}>
                    {C.start}
                  </Button>
                  <Button onClick={loadSamples}>
                    {C.samples}
                    <ArrowUpRight size={17} />
                  </Button>
                </div>
              </section>
            ) : (
              <>
                <div className="portfolio-stats">
                  <div>
                    <span>{U.ideasCount}</span>
                    <strong>{list.length}</strong>
                  </div>
                  <div>
                    <span>{U.avgCii}</span>
                    <strong>
                      {r0(ins.avgCii)}
                      <small>/100</small>
                    </strong>
                  </div>
                  <div>
                    <span>{U.avgRisk}</span>
                    <strong>
                      {r0(ins.avgRisk)}
                      <small>/100</small>
                    </strong>
                  </div>
                </div>
                <section className="card comparison">
                  <div className="card-heading">
                    <h2>{U.tabPortfolio}</h2>
                    <div className="segmented">
                      <button aria-pressed={compare === 'radar'} onClick={() => setCompare('radar')}>
                        {C.chart}
                      </button>
                      <button aria-pressed={compare === 'matrix'} onClick={() => setCompare('matrix')}>
                        {C.matrix}
                      </button>
                    </div>
                  </div>
                  <div className="comparison-body">
                    <div>
                      {compare === 'radar' ? <Radar T={T} series={list} /> : <Matrix T={T} series={list} />}
                    </div>
                    <div className="comparison-legend">
                      {list.map((idea, i) => (
                        <button key={idea.id} onClick={() => openIdea(idea)}>
                          <span style={{ background: idea.color }}>{i + 1}</span>
                          <span>{idea.title}</span>
                          <ArrowUpRight size={15} />
                        </button>
                      ))}
                    </div>
                  </div>
                </section>
                <section className="card ideas-table">
                  <div className="card-heading">
                    <h2>{U.ranked}</h2>
                    <Button variant="text" icon={Plus} onClick={requestReset}>
                      {C.start}
                    </Button>
                  </div>
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>{U.colIdea}</th>
                          <th>{U.colCii}</th>
                          <th>{U.colRisk}</th>
                          <th>{U.colEase}</th>
                          <th>{U.colZone}</th>
                          <th>
                            <span className="sr-only">{C.open}</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...list]
                          .sort((a, b) => b.s.priority - a.s.priority)
                          .map((idea) => (
                            <tr key={idea.id}>
                              <td>
                                <button className="idea-link" onClick={() => openIdea(idea)}>
                                  {idea.title}
                                  <span>
                                    {idea.sampleIndex != null ? C.sample + ' · ' : ''}
                                    {idea.industry}
                                  </span>
                                </button>
                              </td>
                              <td>{r0(idea.s.cii)}</td>
                              <td>{r0(idea.s.risk)}</td>
                              <td>{r0(idea.s.ease)}</td>
                              <td>
                                <span className="badge green">{T.zones[idea.s.zone].name}</span>
                              </td>
                              <td>
                                <div className="table-actions">
                                  <button
                                    className="icon-btn"
                                    aria-label={`${C.open}: ${idea.title}`}
                                    onClick={() => openIdea(idea)}
                                  >
                                    <ArrowUpRight size={18} />
                                  </button>
                                  <button
                                    className="icon-btn"
                                    aria-label={`${C.remove}: ${idea.title}`}
                                    onClick={() => setModal({ type: 'remove', id: idea.id })}
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </section>
                <section className="card mix-card">
                  <h2>{U.mix}</h2>
                  <div className="mix-bar">
                    {Object.entries(ins.pct).map(
                      ([key, value], i) =>
                        value > 0 && (
                          <div
                            key={key}
                            style={{ width: `${value}%`, background: dimColors[i] }}
                            title={`${T.horizons[key]}: ${r0(value)}%`}
                          />
                        ),
                    )}
                  </div>
                  <div className="mix-legend">
                    {Object.entries(ins.pct).map(([key, value], i) => (
                      <span key={key}>
                        <i style={{ background: dimColors[i] }} />
                        {T.horizons[key]} <strong>{r0(value)}%</strong>
                      </span>
                    ))}
                  </div>
                  <p>{C.mixNote}</p>
                  {ins.notes.map(([, note], i) => (
                    <p key={i}>{note}</p>
                  ))}
                </section>
                {!ideas.some((i) => i.sampleIndex != null) && (
                  <Button onClick={loadSamples}>
                    {C.samples}
                    <ArrowUpRight size={17} />
                  </Button>
                )}
              </>
            ))}
          <footer className="workspace-footer">
            <span>
              Asturlab 4P <span className="footer-divider">/</span> أسطرلاب
            </span>
            <button onClick={() => navigate('framework')}>
              {C.framework}
              <ArrowUpRight size={13} />
            </button>
          </footer>
        </main>
      </div>
      {toast && (
        <div className="toast" role="status">
          <CheckCheck size={18} />
          {toast}
        </div>
      )}
      {modal && (
        <Modal
          title={
            modal.type === 'export' ? C.exportTitle : modal.type === 'reset' ? C.resetTitle : C.removeTitle
          }
          onClose={() => setModal(null)}
          closeLabel={C.close}
          wide={modal.type === 'export'}
        >
          {modal.type === 'export' ? (
            <>
              <p className="muted">{C.exportHint}</p>
              <textarea className="export-text" readOnly aria-label={C.exportTitle} value={modal.text} />
              <div className="modal-actions">
                <Button
                  icon={Copy}
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(modal.text);
                      setToast(C.copied);
                    } catch {
                      document.querySelector('.export-text')?.select();
                    }
                  }}
                >
                  {U.copy}
                </Button>
                <Button variant="primary" icon={Download} onClick={download}>
                  {C.download}
                </Button>
              </div>
            </>
          ) : (
            <>
              <p>{modal.type === 'reset' ? C.resetBody : C.removeBody}</p>
              <div className="modal-actions">
                <Button onClick={() => setModal(null)}>{C.cancel}</Button>
                <Button
                  variant={modal.type === 'remove' ? 'danger' : 'primary'}
                  onClick={() => {
                    if (modal.type === 'reset') reset();
                    else {
                      setIdeas((xs) => xs.filter((i) => i.id !== modal.id));
                      if (draft.id === modal.id) patch({ id: null });
                      setModal(null);
                      setToast(C.removedToast);
                    }
                  }}
                >
                  {modal.type === 'reset' ? C.confirm : C.remove}
                </Button>
              </div>
            </>
          )}
        </Modal>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
