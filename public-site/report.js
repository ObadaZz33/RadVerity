(function () {
  'use strict';
  const h = React.createElement;
  const DIMENSIONS = ['product', 'process', 'position', 'paradigm'];
  const COPY = {
    en: {
      title: 'Your innovation report',
      eyebrow: 'RADVERITY · YOUR NEXT MOVE',
      intro: 'Start with the short version. Choose a section from the menu to explore more.',
      sections: [
        'The short version',
        'Innovation scores',
        'The four dimensions',
        'Alternatives & competitors',
        'Customers & demand',
        'Making it work',
        'Risks & questions',
        'Opportunities & next steps',
        'How much to trust this',
      ],
      dims: { product: 'Product', process: 'Process', position: 'Position', paradigm: 'Paradigm' },
      reading: 'Jump to a section',
      analysisTab: 'Analysis & writing',
      chartsTab: 'Charts',
      chartIntro:
        'Use the charts for a quick visual read; choose Analysis & writing for the reasoning behind them.',
      chartRadar: '4P radar',
      chartMatrix: 'Risk & feasibility',
      chartCompare: 'Compare saved ideas',
      chartSelf: 'Your ratings',
      chartReview: 'Radverity review',
      chartCurrent: 'This idea',
      chartSaved: 'Choose saved ideas to compare',
      chartNone:
        'There are no other saved ideas on this device yet. Save another idea in your portfolio to compare it here.',
      chartBuild: 'Build feasibility',
      chartDemand: 'Customer demand risk',
      chartNote:
        'This matrix uses your feasibility and demand-risk answers; it is a planning aid, not a prediction.',
      chartNoStats: 'The numeric feasibility and demand-risk answers are not available for this report.',
      chartError: 'This chart could not be displayed. Your written report is still available.',
      chartNoScores: 'No comparable 4P scores are available yet.',
      chartMax: 'Choose up to three saved ideas.',
      zoneUncertain: 'High uncertainty',
      zoneTestDemand: 'Test demand first',
      zoneImprove: 'Improve delivery',
      zonePilot: 'Pilot or test now',
      strengths: 'What looks strong',
      gaps: 'What is still unclear',
      next: 'Try this first',
      self: 'Your score',
      ai: 'Review score',
      meaning: 'What this measures',
      evidence: 'What your answers indicate',
      comparison: 'Compared with current practice',
      rationale: 'Why this score',
      limits: 'Limitations',
      improvement: 'How to develop it',
      validation: 'How to test it',
      difference: 'Compared with your own rating',
      what: 'What it offers',
      similar: 'Where it overlaps',
      different: 'Where it differs',
      lesson: 'What to learn',
      kinds: {
        direct: 'Direct competitor',
        indirect: 'Indirect alternative',
        analog: 'Example from another market',
      },
      noComparables:
        'The available information does not support naming comparable companies with confidence. Clarify the location and competitor names before relying on a local comparison.',
      customers: 'Who the customer is',
      problem: 'The problem to solve',
      alternatives: 'What customers use today',
      switchingReason: 'Why customers might switch',
      demandEvidence: 'What supports demand',
      experiment: 'Demand validation experiment',
      requirements: 'What you need',
      control: 'Who controls it',
      access: 'How realistic your access is',
      defensibility: 'How easily others can copy it',
      feasibility: 'Can it be delivered?',
      priorities: { high: 'Test first', medium: 'Test next', low: 'Monitor' },
      reason: 'Why it matters',
      impact: 'Potential effect',
      mitigation: 'How to reduce it',
      unknown: 'What remains unknown',
      opportunities: 'Ways to strengthen the idea',
      plan: 'Your next steps',
      goal: 'Step',
      action: 'Try',
      success: 'A sign it worked',
      progress: 'Steps done',
      markDone: 'Mark this step done',
      confidence: 'Confidence in this assessment',
      levels: { high: 'High', medium: 'Medium', low: 'Low' },
      assumptions: 'Assumptions',
      missing: 'Information that could change the verdict',
      basis: 'Basis of the assessment',
      scale:
        '0 = routine in the industry · 100 = no known equivalent anywhere. Novelty is not a prediction of business success.',
      loading: 'Radverity is analyzing your answers',
      loadingBody:
        'Your report will appear here automatically. If you lose your connection, return in this browser to resume.',
      wait: 'Still working on the full report. You do not need to press Finish again.',
      idle: 'Your answers are ready',
      idleBody: 'Generate your report here. You can return in this browser for seven days.',
      retry: 'Try again',
      generate: 'Generate report',
      edit: 'Review my answers',
      errorTitle: 'Your report is not ready yet',
      errors: {
        report_not_configured:
          'Report generation is temporarily unavailable. Your answers have been kept; please try again later.',
        rate_limited: 'You have reached the review limit. Please wait about 10 minutes before trying again.',
        daily_limit: 'The daily report limit has been reached. Please try again tomorrow.',
        request_too_large: 'Your answers are saved. Shorten your idea description or competitor list and try again.',
        invalid_request:
          'Some answers are incomplete. Review your idea details and answers before trying again.',
        incomplete_report:
          'The analysis did not return a complete report. Your answers are safe; please try again.',
        provider_busy: 'The analysis service is busy. Please try again later.',
        report_unavailable: 'The analysis could not be completed. Your answers are safe; please try again.',
        timeout: 'This is taking longer than expected. Try again to check for your report.',
        connection_lost: 'We lost the connection. Reconnect and try again to resume your report.',
      },
      privacy:
        'When you press Finish, Radverity sends your idea and answers to Cloudflare Workers AI for analysis. Only the site owner can access the archive, which keeps your submission and report until the owner deletes them. Anyone with your private report link can read your report for seven days. Leave out sensitive details.',
      boundary:
        'This assessment uses your answers and general model knowledge, not live market research. Check important claims before committing resources.',
    },
    ar: {
      title: 'تقرير الابتكار الخاص بفكرتك',
      eyebrow: 'RADVERITY · خطوتك التالية',
      intro: 'ابدأ بالخلاصة السريعة، ثم اختر قسمًا من القائمة لاستكشاف التفاصيل.',
      sections: [
        'الخلاصة السريعة',
        'درجات الجدة',
        'الأبعاد الأربعة',
        'المنافسون والبدائل',
        'العملاء والطلب',
        'التنفيذ والموارد',
        'المخاطر والأسئلة',
        'فرص وخطوات عملية',
        'حدود التقييم',
      ],
      dims: { product: 'المنتج', process: 'العملية', position: 'الموقع في السوق', paradigm: 'نموذج العمل' },
      reading: 'انتقل إلى قسم',
      analysisTab: 'التحليل والكتابة',
      chartsTab: 'الرسوم البيانية',
      chartIntro: 'استخدم الرسوم لفهم النتائج بسرعة، وافتح قسم التحليل والكتابة لمعرفة أسبابها.',
      chartRadar: 'رادار الأبعاد الأربعة',
      chartMatrix: 'مصفوفة المخاطر والجدوى',
      chartCompare: 'مقارنة الأفكار المحفوظة',
      chartSelf: 'تقييمك',
      chartReview: 'مراجعة رادفيريتي',
      chartCurrent: 'هذه الفكرة',
      chartSaved: 'اختر أفكارًا محفوظة للمقارنة',
      chartNone: 'لا توجد أفكار أخرى محفوظة على هذا الجهاز. احفظ فكرة أخرى في محفظتك لتظهر هنا.',
      chartBuild: 'جاهزية التنفيذ',
      chartDemand: 'مخاطر طلب العملاء',
      chartNote: 'تعرض المصفوفة إجاباتك عن الجاهزية ومخاطر الطلب؛ وهي وسيلة للتخطيط وليست تنبؤًا بالنجاح.',
      chartNoStats: 'لا تتوفر في هذا التقرير درجات رقمية للجدوى ومخاطر الطلب.',
      chartError: 'تعذّر عرض هذا الرسم. ما زال بإمكانك قراءة التحليل المكتوب.',
      chartNoScores: 'لا تتوفر درجات أبعاد قابلة للمقارنة بعد.',
      chartMax: 'يمكن اختيار ثلاث أفكار كحد أقصى.',
      zoneUncertain: 'عدم يقين مرتفع',
      zoneTestDemand: 'اختبر الطلب أولًا',
      zoneImprove: 'حسّن التنفيذ',
      zonePilot: 'ابدأ بتجربة صغيرة',
      strengths: 'ما يبدو قويًا',
      gaps: 'ما زال غير واضح',
      next: 'جرّب هذا أولًا',
      self: 'درجتك',
      ai: 'درجة المراجعة',
      meaning: 'ماذا يقيس هذا البعد؟',
      evidence: 'ماذا تشير إجاباتك؟',
      comparison: 'المقارنة بما هو معتاد في القطاع',
      rationale: 'لماذا مُنحت هذه الدرجة؟',
      limits: 'نقاط الضعف والحدود',
      improvement: 'كيف تطوّر الفكرة؟',
      validation: 'كيف تختبر هذا التطوير؟',
      difference: 'المقارنة بتقييمك الشخصي',
      what: 'ماذا يقدم؟',
      similar: 'وجه التشابه',
      different: 'وجه الاختلاف',
      lesson: 'ما الذي يمكن تعلّمه؟',
      kinds: { direct: 'منافس مباشر', indirect: 'بديل غير مباشر', analog: 'مثال من سوق أو قطاع آخر' },
      noComparables:
        'المعلومات المتاحة لا تكفي لتسمية منافسين بثقة. حدّد المنطقة وأسماء المنافسين بوضوح قبل الاعتماد على مقارنة محلية.',
      customers: 'من هو العميل؟',
      problem: 'ما المشكلة التي تحلّها؟',
      alternatives: 'ما البدائل التي يستخدمها اليوم؟',
      switchingReason: 'لماذا قد ينتقل إلى فكرتك؟',
      demandEvidence: 'ما الدليل على وجود طلب؟',
      experiment: 'تجربة عملية لاختبار الطلب',
      requirements: 'ما الذي تحتاجه؟',
      control: 'من يتحكم في هذه الموارد؟',
      access: 'مدى واقعية وصولك إليها',
      defensibility: 'مدى سهولة تقليد الفكرة',
      feasibility: 'هل يمكن تنفيذها؟',
      priorities: { high: 'اختبره أولًا', medium: 'اختبره تاليًا', low: 'تابعه' },
      reason: 'سبب أهميته',
      impact: 'الأثر المحتمل',
      mitigation: 'كيف تقلّله؟',
      unknown: 'ما الذي لا نعرفه بعد؟',
      opportunities: 'فرص لتقوية الفكرة',
      plan: 'خطواتك التالية',
      goal: 'الخطوة',
      action: 'جرّب',
      success: 'علامة النجاح',
      progress: 'الخطوات المنجزة',
      markDone: 'تمت هذه الخطوة',
      confidence: 'الثقة بهذا التقييم',
      levels: { high: 'مرتفعة', medium: 'متوسطة', low: 'منخفضة' },
      assumptions: 'الافتراضات المستخدمة',
      missing: 'معلومات قد تغيّر الحكم',
      basis: 'أساس هذا التقييم',
      scale:
        '٠ = أمر معتاد في القطاع · ١٠٠ = لا يوجد نظير معروف في أي مكان. الجدة ليست توقعًا لنجاح المشروع.',
      loading: 'رادفيريتي تحلّل إجاباتك',
      loadingBody:
        'سيظهر تقريرك هنا تلقائيًا. إذا انقطع الاتصال، ارجع إلى الموقع من المتصفح نفسه لمتابعة طلبك.',
      wait: 'ما زلنا نعمل على التقرير الكامل. لا تحتاج إلى الضغط على «إنهاء» مرة أخرى.',
      idle: 'إجاباتك جاهزة للتحليل',
      idleBody: 'أنشئ تقريرك هنا. يمكنك الرجوع إليه من المتصفح نفسه لمدة سبعة أيام.',
      retry: 'إعادة المحاولة',
      generate: 'توليد التقرير',
      edit: 'مراجعة إجاباتي',
      errorTitle: 'لم يكتمل تقريرك بعد',
      errors: {
        report_not_configured: 'توليد التقارير غير متاح مؤقتًا. احتفظنا بإجاباتك؛ حاول مجددًا لاحقًا.',
        rate_limited: 'وصلت إلى حد التحليلات المتاحة. انتظر نحو عشر دقائق قبل إعادة المحاولة.',
        daily_limit: 'تم بلوغ الحد اليومي للتقارير. حاول مجددًا غدًا.',
        request_too_large: 'إجاباتك محفوظة. اختصر وصف الفكرة أو قائمة المنافسين ثم حاول مجددًا.',
        invalid_request: 'بعض الإجابات غير مكتملة. راجع تفاصيل الفكرة والإجابات ثم حاول مجددًا.',
        incomplete_report: 'لم يصل التحليل كاملًا. إجاباتك محفوظة؛ يمكنك إعادة المحاولة.',
        provider_busy: 'خدمة التحليل مشغولة حاليًا. حاول مجددًا لاحقًا.',
        report_unavailable: 'تعذّر إكمال التحليل. إجاباتك محفوظة؛ يمكنك إعادة المحاولة.',
        timeout: 'استغرق التحليل وقتًا أطول من المتوقع. أعد المحاولة للتحقق من جاهزية تقريرك.',
        connection_lost: 'انقطع الاتصال. تأكّد من اتصالك بالإنترنت ثم أعد المحاولة لمتابعة طلبك.',
      },
      privacy:
        'عند الضغط على «إنهاء التقييم»، تُرسل رادفيريتي فكرتك وإجاباتك إلى Cloudflare Workers AI لتحليلها. يحتفظ الموقع بطلبك وتقريرك في أرشيف خاص لا يطّلع عليه إلا مالك الموقع إلى أن يحذفهما. يمكن لمن يملك رابط تقريرك الخاص قراءته لمدة سبعة أيام. تجنّب إدخال معلومات حسّاسة.',
      boundary:
        'يعتمد التقييم على إجاباتك والمعرفة العامة للنموذج، وليس على بحث مباشر في السوق. تحقّق من الادعاءات المهمة قبل تخصيص الموارد.',
    },
  };
  function Paragraphs({ text }) {
    return String(text || '')
      .split(/\n\s*\n/)
      .filter(Boolean)
      .map((p, i) => h('p', { key: i }, p));
  }
  function Block({ label, text, items, accent = false }) {
    if (!text && !items?.length) return null;
    return h(
      'div',
      { className: `rv-block${accent ? ' rv-callout' : ''}` },
      h('h4', null, label),
      text && h(Paragraphs, { text }),
      items?.length > 0 &&
        h(
          'ul',
          null,
          items.map((item, i) => h('li', { key: i }, item)),
        ),
    );
  }
  function Section({ index, copy, children, active }) {
    if (!active) return null;
    const headingId = `rv-heading-${index}`;
    const contentId = `rv-content-${index}`;
    return h(
      'section',
      { id: `rv-section-${index}`, className: 'rv-section is-open', 'aria-labelledby': headingId },
      h(
        'header',
        { className: 'rv-section-heading' },
        h('span', { 'aria-hidden': true }, String(index + 1).padStart(2, '0')),
        h('h2', { id: headingId }, copy.sections[index]),
      ),
      h('div', { id: contentId, className: 'rv-section-content' }, children),
    );
  }
  const CHART_COLORS = ['#28745d', '#a36b21', '#6f78a8', '#a35e68'];
  function RadarChart({ series, labels, noScores }) {
    const cx = 180,
      cy = 142,
      maxR = 100;
    const point = (value, index, radius = maxR) => {
      const angle = -Math.PI / 2 + (index * Math.PI) / 2;
      const distance = (radius * Math.max(0, Math.min(100, Number(value) || 0))) / 100;
      return [cx + Math.cos(angle) * distance, cy + Math.sin(angle) * distance];
    };
    const ring = (level) =>
      labels
        .map((_, i) => {
          const angle = -Math.PI / 2 + (i * Math.PI) / 2;
          return `${cx + (Math.cos(angle) * maxR * level) / 100},${cy + (Math.sin(angle) * maxR * level) / 100}`;
        })
        .join(' ');
    if (!series.length) return h('p', { className: 'rv-chart-empty' }, noScores);
    const axes = labels.map((label, i) => {
      const [x, y] = point(100, i);
      const labelX = cx + Math.cos(-Math.PI / 2 + (i * Math.PI) / 2) * 128;
      const labelY = cy + Math.sin(-Math.PI / 2 + (i * Math.PI) / 2) * 128 + 4;
      return h(
        React.Fragment,
        { key: label },
        h('line', { x1: cx, y1: cy, x2: x, y2: y, className: 'rv-radar-axis' }),
        h('text', { x: labelX, y: labelY, className: 'rv-radar-label' }, label),
      );
    });
    const polygons = series.map((item, index) => {
      const color = item.color || CHART_COLORS[index % CHART_COLORS.length];
      const dots = item.values.map((value, i) => {
        const [x, y] = point(value, i);
        return h(
          'circle',
          {
            key: `${item.id || item.label}-${i}`,
            cx: x,
            cy: y,
            r: 4,
            fill: color,
            className: 'rv-radar-dot',
          },
          h('title', null, `${item.label}: ${labels[i]} ${value}/100`),
        );
      });
      return h(
        React.Fragment,
        { key: item.id || item.label },
        h('polygon', {
          points: item.values.map((value, i) => point(value, i).join(',')).join(' '),
          className: 'rv-radar-series',
          style: { '--series-color': color },
          'aria-label': item.label,
        }),
        dots,
      );
    });
    const legend = series.map((item, index) =>
      h(
        'span',
        { key: item.id || item.label },
        h('i', { style: { background: item.color || CHART_COLORS[index % CHART_COLORS.length] } }),
        item.label,
      ),
    );
    const rows = labels.map((label, i) =>
      h(
        'div',
        { key: label },
        h('span', null, label),
        series.map((item, index) =>
          h(
            'strong',
            {
              key: item.id || item.label,
              style: { color: item.color || CHART_COLORS[index % CHART_COLORS.length] },
            },
            String(item.values[i]),
          ),
        ),
      ),
    );
    return h(
      'div',
      { className: 'rv-chart-visual' },
      h(
        'svg',
        { viewBox: '0 0 360 286', role: 'img', 'aria-label': labels.join(', ') },
        [25, 50, 75, 100].map((level) =>
          h('polygon', { key: `ring-${level}`, points: ring(level), className: 'rv-radar-ring' }),
        ),
        axes,
        polygons,
      ),
      h('div', { className: 'rv-chart-legend' }, legend),
      h('div', { className: 'rv-chart-values' }, rows),
    );
  }
  function FeasibilityMatrix({ stats, title, copy }) {
    if (!Number.isFinite(stats?.feasibility) || !Number.isFinite(stats?.adoptionRisk))
      return h('p', { className: 'rv-chart-empty' }, copy.chartNoStats);
    const x = 78,
      y = 32,
      w = 410,
      plotHeight = 242;
    const fx = Math.max(0, Math.min(100, stats.feasibility));
    const risk = Math.max(0, Math.min(100, stats.adoptionRisk));
    const px = x + (w * fx) / 100,
      py = y + plotHeight - (plotHeight * risk) / 100;
    return h(
      'div',
      { className: 'rv-chart-visual' },
      h(
        'svg',
        {
          viewBox: '0 0 520 344',
          role: 'img',
          'aria-label': `${copy.chartBuild} ${fx}/100, ${copy.chartDemand} ${risk}/100`,
        },
        h('rect', { x, y, width: w / 2, height: plotHeight / 2, fill: '#f0dfcd' }),
        h('rect', { x: x + w / 2, y, width: w / 2, height: plotHeight / 2, fill: '#e9e2cd' }),
        h('rect', { x, y: y + plotHeight / 2, width: w / 2, height: plotHeight / 2, fill: '#ece8dc' }),
        h('rect', {
          x: x + w / 2,
          y: y + plotHeight / 2,
          width: w / 2,
          height: plotHeight / 2,
          fill: '#dfece2',
        }),
        h('line', { x1: x + w / 2, y1: y, x2: x + w / 2, y2: y + plotHeight, className: 'rv-matrix-line' }),
        h('line', {
          x1: x,
          y1: y + plotHeight / 2,
          x2: x + w,
          y2: y + plotHeight / 2,
          className: 'rv-matrix-line',
        }),
        h('rect', { x, y, width: w, height: plotHeight, fill: 'none', className: 'rv-matrix-border' }),
        [
          [0, '100'],
          [25, '75'],
          [50, '50'],
          [75, '25'],
          [100, '0'],
        ].map(([v, label]) =>
          h(
            'text',
            {
              key: `y-${v}`,
              x: x - 12,
              y: y + (plotHeight * v) / 100 + 4,
              className: 'rv-matrix-tick',
              textAnchor: 'end',
            },
            label,
          ),
        ),
        [0, 25, 50, 75, 100].map((v) =>
          h(
            'text',
            {
              key: `x-${v}`,
              x: x + (w * v) / 100,
              y: y + plotHeight + 20,
              className: 'rv-matrix-tick',
              textAnchor: 'middle',
            },
            String(v),
          ),
        ),
        h(
          'text',
          { x: x + w * 0.25, y: y + 19, className: 'rv-matrix-zone', textAnchor: 'middle' },
          copy.zoneUncertain,
        ),
        h(
          'text',
          { x: x + w * 0.75, y: y + 19, className: 'rv-matrix-zone', textAnchor: 'middle' },
          copy.zoneTestDemand,
        ),
        h(
          'text',
          { x: x + w * 0.25, y: y + plotHeight / 2 + 20, className: 'rv-matrix-zone', textAnchor: 'middle' },
          copy.zoneImprove,
        ),
        h(
          'text',
          { x: x + w * 0.75, y: y + plotHeight / 2 + 20, className: 'rv-matrix-zone', textAnchor: 'middle' },
          copy.zonePilot,
        ),
        h(
          'circle',
          { cx: px, cy: py, r: 10, className: 'rv-matrix-point' },
          h('title', null, `${title}: ${copy.chartBuild} ${fx}/100 · ${copy.chartDemand} ${risk}/100`),
        ),
        h(
          'text',
          { x: x + w / 2, y: 330, className: 'rv-matrix-axis', textAnchor: 'middle' },
          copy.chartBuild,
        ),
        h(
          'text',
          {
            x: 16,
            y: y + plotHeight / 2,
            className: 'rv-matrix-axis',
            textAnchor: 'middle',
            transform: `rotate(-90 16 ${y + plotHeight / 2})`,
          },
          copy.chartDemand,
        ),
      ),
      h(
        'div',
        { className: 'rv-chart-legend' },
        h('span', null, h('i', { className: 'rv-matrix-legend-dot' }), title),
      ),
      h(
        'div',
        { className: 'rv-chart-values' },
        h('div', null, h('span', null, copy.chartBuild), h('strong', null, `${fx}/100`)),
        h('div', null, h('span', null, copy.chartDemand), h('strong', null, `${risk}/100`)),
      ),
      h('p', { className: 'rv-note' }, copy.chartNote),
    );
  }
  function ChartsPanel({
    report,
    title,
    selfScores,
    chartStats,
    savedIdeas,
    chartTab,
    setChartTab,
    selectedIdeas,
    setSelectedIdeas,
    copy: c,
  }) {
    const radarSeries =
      chartTab === 'radar'
        ? [
            {
              label: c.chartReview,
              values: ['product', 'process', 'position', 'paradigm'].map((key) => report.dims[key].score),
              color: CHART_COLORS[0],
            },
          ]
        : [];
    if (
      chartTab === 'radar' &&
      selfScores &&
      ['product', 'process', 'position', 'paradigm'].every((key) => Number.isFinite(Number(selfScores[key])))
    )
      radarSeries.push({
        label: c.chartSelf,
        values: ['product', 'process', 'position', 'paradigm'].map((key) => Number(selfScores[key])),
        color: CHART_COLORS[1],
      });
    const compareSeries = [];
    if (
      selfScores &&
      ['product', 'process', 'position', 'paradigm'].every((key) => Number.isFinite(Number(selfScores[key])))
    )
      compareSeries.push({
        id: 'current',
        label: title || c.chartCurrent,
        values: ['product', 'process', 'position', 'paradigm'].map((key) => Number(selfScores[key])),
        color: CHART_COLORS[0],
      });
    (savedIdeas || [])
      .filter((item) => selectedIdeas.includes(item.id))
      .slice(0, 3)
      .forEach((item, index) =>
        compareSeries.push({
          id: item.id,
          label: item.title || c.chartCurrent,
          values: ['product', 'process', 'position', 'paradigm'].map(
            (key) => Number(item.scores?.[key]) || 0,
          ),
          color: CHART_COLORS[index + 1],
        }),
      );
    const tabs = [
      ['radar', c.chartRadar],
      ['matrix', c.chartMatrix],
      ['compare', c.chartCompare],
    ];
    const toggleIdea = (id) =>
      setSelectedIdeas((previous) =>
        previous.includes(id)
          ? previous.filter((value) => value !== id)
          : previous.length < 3
            ? [...previous, id]
            : previous,
      );
    return h(
      'section',
      {
        id: 'rv-panel-charts',
        className: 'rv-chart-section',
        role: 'tabpanel',
        'aria-labelledby': 'rv-tab-charts',
      },
      h('p', { className: 'rv-chart-intro' }, c.chartIntro),
      h(
        'div',
        { className: 'rv-chart-tabs', role: 'tablist', 'aria-label': c.chartsTab },
        tabs.map(([key, label]) =>
          h(
            'button',
            {
              key,
              id: `rv-chart-tab-${key}`,
              type: 'button',
              role: 'tab',
              'aria-controls': 'rv-chart-panel',
              'aria-selected': chartTab === key,
              className: chartTab === key ? 'is-active' : '',
              onClick: () => setChartTab(key),
            },
            label,
          ),
        ),
      ),
      h(
        'section',
        {
          id: 'rv-chart-panel',
          className: 'rv-chart-card',
          role: 'tabpanel',
          'aria-labelledby': `rv-chart-tab-${chartTab}`,
        },
        chartTab === 'radar' &&
          h(
            React.Fragment,
            null,
            h('h2', null, c.chartRadar),
            h(RadarChart, {
              series: radarSeries,
              labels: ['product', 'process', 'position', 'paradigm'].map((key) => c.dims[key]),
              noScores: c.chartNoScores,
            }),
          ),
        chartTab === 'matrix' &&
          h(
            React.Fragment,
            null,
            h('h2', null, c.chartMatrix),
            h(FeasibilityMatrix, { stats: chartStats, title, copy: c }),
          ),
        chartTab === 'compare' &&
          h(
            React.Fragment,
            null,
            h('h2', null, c.chartCompare),
            savedIdeas?.length
              ? h(
                  React.Fragment,
                  null,
                  h(
                    'fieldset',
                    { className: 'rv-compare-list' },
                    h('legend', null, c.chartSaved),
                    savedIdeas.map((item, index) =>
                      h(
                        'label',
                        { key: item.id, className: 'rv-compare-option' },
                        h('input', {
                          type: 'checkbox',
                          checked: selectedIdeas.includes(item.id),
                          disabled: !selectedIdeas.includes(item.id) && selectedIdeas.length >= 3,
                          onChange: () => toggleIdea(item.id),
                        }),
                        h('span', null, item.title || `${c.chartCurrent} ${index + 1}`),
                      ),
                    ),
                  ),
                  selectedIdeas.length >= 3 && h('p', { className: 'rv-note' }, c.chartMax),
                  h(RadarChart, {
                    series: compareSeries,
                    labels: ['product', 'process', 'position', 'paradigm'].map((key) => c.dims[key]),
                    noScores: c.chartNoScores,
                  }),
                )
              : h('p', { className: 'rv-chart-empty' }, c.chartNone),
          ),
      ),
    );
  }
  class ReportBoundary extends React.Component {
    constructor(props) {
      super(props);
      this.state = { failed: false };
    }
    static getDerivedStateFromError() {
      return { failed: true };
    }
    render() {
      if (!this.state.failed) return this.props.children;
      return h(
        'div',
        { className: 'rv-status', dir: this.props.dir },
        h('p', { role: 'alert' }, this.props.fallback),
        h('button', { type: 'button', className: 'button', onClick: this.props.onBack }, this.props.backLabel),
      );
    }
  }
  function View({
    report,
    state,
    error,
    language,
    title,
    selfScores,
    chartStats,
    comparisonIdeas = [],
    onRetry,
    onEdit,
  }) {
    const c = COPY[language === 'ar' ? 'ar' : 'en'];
    const [slow, setSlow] = React.useState(false);
    const [activeSection, setActiveSection] = React.useState(0);
    const [activePanel, setActivePanel] = React.useState('analysis');
    const [chartTab, setChartTab] = React.useState('radar');
    const [selectedIdeas, setSelectedIdeas] = React.useState(() =>
      comparisonIdeas.slice(0, 2).map((item) => item.id),
    );
    const [openDimensions, setOpenDimensions] = React.useState({});
    const [completedSteps, setCompletedSteps] = React.useState({});
    const revealDimension = (key) => {
      setActiveSection(2);
      setOpenDimensions((previous) => ({ ...previous, [key]: true }));
      setTimeout(
        () =>
          document
            .getElementById(`rv-dimension-${key}`)
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
        50,
      );
    };
    const chooseSection = (index) => setActiveSection(index);
    const toggleDimension = (key) =>
      setOpenDimensions((previous) => ({ ...previous, [key]: !previous[key] }));
    const toggleStep = (index) =>
      setCompletedSteps((previous) => ({ ...previous, [index]: !previous[index] }));
    React.useEffect(() => {
      setSlow(false);
      if (state !== 'loading') return;
      const timer = setTimeout(() => setSlow(true), 45000);
      return () => clearTimeout(timer);
    }, [state]);
    const waiting = ['loading', 'queued', 'processing'].includes(state);
    const queueHeading =
      language === 'ar'
        ? state === 'queued'
          ? 'وصل طلبك، بانتظار التحليل'
          : 'رادفيريتي تحلّل إجاباتك'
        : state === 'queued'
          ? 'Your request is waiting for analysis'
          : 'Radverity is analyzing your answers';
    const queueBody =
      language === 'ar'
        ? 'سيظهر تقريرك هنا تلقائيًا. يمكنك العودة إلى المتصفح نفسه لمتابعة طلبك لمدة سبعة أيام.'
        : 'Your report will appear here automatically. You can return in this browser for seven days.';
    const queueErrors = {
      not_found:
        language === 'ar'
          ? 'الرابط غير صالح أو انتهت مدة إتاحة التقرير.'
          : 'This report link is invalid or has expired.',
      report_failed:
        language === 'ar'
          ? 'تعذّر إكمال التقرير. راجع إجاباتك وجرّب لاحقًا.'
          : 'We could not complete your report. Review your answers and try again later.',
    };
    const header = h(
      'header',
      { className: 'rv-cover' },
      h('div', { className: 'eyebrow' }, c.eyebrow),
      h('h1', null, c.title),
      h('p', { className: 'rv-idea' }, title),
      report && h('p', null, c.intro),
    );
    if (!report)
      return h(
        'div',
        { className: 'rv-report', dir: language === 'ar' ? 'rtl' : 'ltr' },
        header,
        h(
          'section',
          { className: 'rv-status', 'aria-busy': waiting },
          waiting
            ? h(
                'div',
                { role: 'status', 'aria-live': 'polite' },
                h('span', { className: 'rv-spinner', 'aria-hidden': true }),
                h('h2', null, state === 'loading' ? c.loading : queueHeading),
                h('p', null, state === 'loading' ? c.loadingBody : queueBody),
                slow && h('p', null, c.wait),
              )
            : h(
                'div',
                null,
                h('h2', null, state === 'error' ? c.errorTitle : c.idle),
                h(
                  'p',
                  { role: state === 'error' ? 'alert' : undefined },
                  state === 'error'
                    ? queueErrors[error] || c.errors[error] || c.errors.report_unavailable
                    : c.idleBody,
                ),
                h(
                  'button',
                  { type: 'button', className: 'button primary', onClick: onRetry },
                  state === 'error' ? c.retry : c.generate,
                ),
              ),
          h('button', { type: 'button', className: 'button rv-edit', onClick: onEdit }, c.edit),
        ),
      );
    return h(
      ReportBoundary,
      {
        key: report.generatedAt || title, fallback: c.errors.incomplete_report,
        dir: language === 'ar' ? 'rtl' : 'ltr', onBack: onEdit, backLabel: c.edit,
      },
      h(
        'article',
        { className: 'rv-report', dir: language === 'ar' ? 'rtl' : 'ltr' },
        header,
        h(
          'div',
          { className: 'rv-main-tabs', role: 'tablist', 'aria-label': c.title },
          h(
            'button',
            {
              id: 'rv-tab-analysis',
              type: 'button',
              role: 'tab',
              'aria-controls': 'rv-panel-analysis',
              'aria-selected': activePanel === 'analysis',
              className: activePanel === 'analysis' ? 'is-active' : '',
              onClick: () => setActivePanel('analysis'),
            },
            c.analysisTab,
          ),
          h(
            'button',
            {
              id: 'rv-tab-charts',
              type: 'button',
              role: 'tab',
              'aria-controls': 'rv-panel-charts',
              'aria-selected': activePanel === 'charts',
              className: activePanel === 'charts' ? 'is-active' : '',
              onClick: () => setActivePanel('charts'),
            },
            c.chartsTab,
          ),
        ),
        activePanel === 'analysis' &&
          h(
            'div',
            {
              id: 'rv-panel-analysis',
              className: 'rv-report-layout',
              role: 'tabpanel',
              'aria-labelledby': 'rv-tab-analysis',
            },
            h(
              'nav',
              { className: 'rv-contents', 'aria-label': c.reading },
              h('h2', null, c.reading),
              h(
                'ol',
                null,
                c.sections.map((label, i) =>
                  h(
                    'li',
                    { key: i },
                    h(
                      'button',
                      {
                        type: 'button',
                        className: `rv-nav-item${activeSection === i ? ' is-active' : ''}`,
                        'aria-current': activeSection === i ? 'page' : undefined,
                        onClick: () => chooseSection(i),
                      },
                      label,
                    ),
                  ),
                ),
              ),
              h('button', { type: 'button', className: 'button', onClick: onEdit }, c.edit),
            ),
            h(
              'div',
              { className: 'rv-body' },
              h(
                Section,
                { index: 0, copy: c, active: activeSection === 0 },
                h(Paragraphs, { text: report.summary.understanding }),
                h('div', { className: 'rv-verdict' }, h(Paragraphs, { text: report.summary.verdict })),
                h(
                  'div',
                  { className: 'rv-two' },
                  h(Block, { label: c.strengths, items: report.summary.strengths }),
                  h(Block, { label: c.gaps, items: report.summary.gaps }),
                ),
                h(Block, { label: c.next, text: report.summary.firstStep, accent: true }),
              ),
              h(
                Section,
                { index: 1, copy: c, active: activeSection === 1 },
                h(
                  'div',
                  { className: 'rv-scores' },
                  DIMENSIONS.map((key) =>
                    h(
                      'button',
                      {
                        type: 'button',
                        onClick: () => revealDimension(key),
                        className: 'rv-score',
                        key,
                        'aria-label': `${c.dims[key]}: ${report.dims[key].score}/100`,
                      },
                      h('h3', null, c.dims[key]),
                      h('div', { className: 'rv-number' }, report.dims[key].score, h('small', null, '/100')),
                      h(
                        'span',
                        { className: 'rv-track', 'aria-hidden': true },
                        h('i', { style: { width: `${report.dims[key].score}%` } }),
                      ),
                      h('p', null, `${c.self}: ${selfScores?.[key] ?? '—'}/100`),
                    ),
                  ),
                ),
                h('p', { className: 'rv-note' }, c.scale),
              ),
              h(
                Section,
                { index: 2, copy: c, active: activeSection === 2 },
                DIMENSIONS.map((key) => {
                  const d = report.dims[key];
                  const expanded = !!openDimensions[key];
                  return h(
                    'section',
                    {
                      key,
                      id: `rv-dimension-${key}`,
                      className: `rv-dimension${expanded ? ' is-open' : ''}`,
                    },
                    h(
                      'header',
                      null,
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'rv-dimension-toggle',
                          'aria-expanded': expanded,
                          'aria-controls': `rv-dimension-content-${key}`,
                          onClick: () => toggleDimension(key),
                        },
                        h('span', null, c.dims[key]),
                        h('span', { className: 'rv-pill' }, `${d.score}/100`),
                        h('span', { className: 'rv-chevron', 'aria-hidden': true }, '⌄'),
                      ),
                    ),
                    expanded &&
                      h(
                        'div',
                        { id: `rv-dimension-content-${key}`, className: 'rv-dimension-content' },
                        h(Block, { label: c.meaning, text: d.meaning }),
                        h(Block, { label: c.evidence, items: d.evidence }),
                        h(Block, { label: c.comparison, text: d.comparison }),
                        h(Block, { label: c.rationale, text: d.rationale, accent: true }),
                        h(
                          'div',
                          { className: 'rv-two' },
                          h(Block, { label: c.strengths, items: d.strengths }),
                          h(Block, { label: c.limits, items: d.limitations }),
                        ),
                        h(Block, { label: c.difference, text: d.selfAssessmentDifference }),
                        h(Block, { label: c.improvement, text: d.improvement }),
                        h(Block, { label: c.validation, text: d.validation, accent: true }),
                      ),
                  );
                }),
              ),
              h(
                Section,
                { index: 3, copy: c, active: activeSection === 3 },
                report.similar.length
                  ? report.similar.map((item, i) =>
                      h(
                        'article',
                        { className: 'rv-comparable', key: i },
                        h(
                          'header',
                          null,
                          h('h3', null, item.name),
                          h('span', { className: 'rv-pill' }, c.kinds[item.kind]),
                        ),
                        h(Block, { label: c.what, text: item.what }),
                        h(
                          'div',
                          { className: 'rv-two' },
                          h(Block, { label: c.similar, text: item.similarity }),
                          h(Block, { label: c.different, text: item.difference }),
                        ),
                        h(Block, { label: c.lesson, text: item.lesson, accent: true }),
                      ),
                    )
                  : h('p', null, c.noComparables),
              ),
              h(
                Section,
                { index: 4, copy: c, active: activeSection === 4 },
                ['customers', 'problem', 'alternatives', 'switchingReason'].map((key) =>
                  h(Block, { key, label: c[key], text: report.demand[key] }),
                ),
                h(Block, { label: c.demandEvidence, text: report.demand.evidence }),
                h(Block, { label: c.gaps, items: report.demand.gaps }),
                h(Block, { label: c.experiment, text: report.demand.test, accent: true }),
              ),
              h(
                Section,
                { index: 5, copy: c, active: activeSection === 5 },
                h(Block, { label: c.requirements, items: report.assets.requirements }),
                ['control', 'access', 'defensibility', 'feasibility'].map((key) =>
                  h(Block, { key, label: c[key], text: report.assets[key] }),
                ),
              ),
              h(
                Section,
                { index: 6, copy: c, active: activeSection === 6 },
                report.risks.map((item, i) =>
                  h(
                    'article',
                    { className: 'rv-risk', key: i },
                    h(
                      'header',
                      null,
                      h('h3', null, item.title),
                      h(
                        'span',
                        { className: `rv-pill rv-priority-${item.priority}` },
                        c.priorities[item.priority],
                      ),
                    ),
                    ['reason', 'impact', 'mitigation', 'unknown'].map((key) =>
                      h(Block, { key, label: c[key], text: item[key] }),
                    ),
                  ),
                ),
              ),
              h(
                Section,
                { index: 7, copy: c, active: activeSection === 7 },
                h('h3', null, c.opportunities),
                report.opportunities.map((item, i) =>
                  h(
                    'article',
                    { className: 'rv-opportunity', key: i },
                    h('h4', null, item.title),
                    h(Paragraphs, { text: item.explanation }),
                    h(Block, { label: c.validation, text: item.test }),
                  ),
                ),
                h('h3', { className: 'rv-plan-title' }, c.plan),
                h(
                  'p',
                  { className: 'rv-progress', role: 'status' },
                  `${c.progress}: ${Object.values(completedSteps).filter(Boolean).length}/${report.actionPlan.length}`,
                ),
                h(
                  'ol',
                  { className: 'rv-action-plan' },
                  report.actionPlan.map((item, i) =>
                    h(
                      'li',
                      { key: i, className: completedSteps[i] ? 'is-complete' : '' },
                      h(
                        'span',
                        { className: 'rv-step', 'aria-hidden': true },
                        completedSteps[i] ? '✓' : i + 1,
                      ),
                      h(
                        'div',
                        null,
                        h(
                          'label',
                          { className: 'rv-step-toggle' },
                          h('input', {
                            type: 'checkbox',
                            checked: !!completedSteps[i],
                            onChange: () => toggleStep(i),
                          }),
                          h('span', null, item.goal),
                        ),
                        h(Paragraphs, { text: item.action }),
                        h(Block, { label: c.success, text: item.success, accent: true }),
                      ),
                    ),
                  ),
                ),
              ),
              h(
                Section,
                { index: 8, copy: c, active: activeSection === 8 },
                h(
                  'p',
                  { className: 'rv-confidence' },
                  c.confidence,
                  ': ',
                  h('strong', null, c.levels[report.confidence.level]),
                ),
                h(Paragraphs, { text: report.confidence.reason }),
                h(Block, { label: c.assumptions, items: report.confidence.assumptions }),
                h(Block, { label: c.missing, items: report.confidence.missing }),
                h(Block, { label: c.basis, text: report.confidence.basis }),
                h('p', { className: 'rv-note' }, c.boundary),
              ),
            ),
          ),
        activePanel === 'charts' &&
          h(
            ReportBoundary,
            { fallback: c.chartError, onBack: () => setActivePanel('analysis'), backLabel: c.analysisTab },
            h(ChartsPanel, {
              report,
              title,
              selfScores,
              chartStats,
              savedIdeas: comparisonIdeas,
              chartTab,
              setChartTab,
              selectedIdeas,
              setSelectedIdeas,
              copy: c,
            }),
          ),
      ),
    );
  }
  async function request(payload, options = {}) {
    const body = await window.RadverityQueue.request(payload, options);
    if (
      !body.report?.summary ||
      !DIMENSIONS.every((k) => Number.isInteger(body.report?.dims?.[k]?.score)) ||
      !body.report?.confidence ||
      !Array.isArray(body.report.actionPlan)
    )
      throw new Error('incomplete_report');
    return body;
  }
  function ReceiptView({ receipt }) {
    const [result, setResult] = React.useState(null),
      [state, setState] = React.useState('queued'),
      [error, setError] = React.useState(''),
      [retry, setRetry] = React.useState(0);
    React.useEffect(() => {
      const ctl = new AbortController();
      setError('');
      setState('queued');
      window.RadverityQueue.poll(receipt, { signal: ctl.signal, onStatus: setState })
        .then((value) => {
          setResult(value);
          setState('success');
        })
        .catch((e) => {
          if (!ctl.signal.aborted) {
            setError(e.message);
            setState('error');
          }
        });
      return () => ctl.abort();
    }, [receipt, retry]);
    return h(
      'main',
      { style: { maxWidth: '1200px', margin: 'auto', padding: '24px' } },
      h(View, {
        report: result?.report,
        state,
        error,
        language: result?.language || 'ar',
        title: 'RADVERITY · رادفيريتي',
        onRetry: () => setRetry((v) => v + 1),
        onEdit: () => {
          window.location.href = '/';
        },
      }),
    );
  }
  window.RadverityReport = { View, ReceiptView, ChartsPanel, request, copy: COPY };
})();
