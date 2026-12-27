(() => {
  'use strict';
  const archive = document.querySelector('#archive');
  const language = document.querySelector('#language');
  const small = window.matchMedia('(max-width: 760px)');
  const base = '/api/owner/assessments';
  const words = {
    archive: ['Private archive', 'الأرشيف الخاص'],
    submissions: ['Submissions', 'التقييمات'],
    refresh: ['Refresh', 'تحديث'], signout: ['Sign out', 'تسجيل الخروج'],
    more: ['Load older submissions', 'عرض تقييمات أقدم'], loading: ['Loading…', 'جارٍ التحميل…'],
    retry: ['Try again', 'حاول مجددًا'], back: ['All submissions', 'كل التقييمات'],
    error: ['Couldn’t load the archive. Try again.', 'تعذّر تحميل الأرشيف. حاول مجددًا.'],
    empty: ['Submitted assessments will appear here.', 'ستظهر التقييمات هنا بعد إرسالها.'],
    select: ['Select a submission to see its answers and analysis.', 'اختر تقييمًا لقراءة الإجابات والتحليل.'],
    vanished: ['This submission is unavailable.', 'هذا التقييم غير متاح.'],
    completed: ['Complete', 'مكتمل'], processing: ['Analyzing', 'قيد التحليل'],
    queued: ['Waiting', 'في الانتظار'], failed: ['Failed', 'تعذّر التحليل'],
    pending: ['The report is still being prepared.', 'لا يزال التقرير قيد الإعداد.'],
    unavailable: ['No report was generated. The answers are available.', 'لم يصدر تقرير. لا تزال الإجابات متاحة.'],
    answers: ['Answers', 'الإجابات'], report: ['Analysis', 'التحليل'], overview: ['Idea details', 'تفاصيل الفكرة'],
    industry: ['Industry', 'القطاع'], competitors: ['Named competitors', 'المنافسون المذكورون'],
    context: ['Submitted by', 'صاحب التقييم'], offer: ['Offering', 'نوع العرض'], market: ['Audience', 'الجمهور'],
    form: ['Format', 'طبيعة العرض'], unit: ['Company or team', 'الشركة أو الفريق'],
    startup: ['Founder', 'مؤسس مشروع'], organisation: ['Company team', 'فريق شركة'],
    service: ['Service', 'خدمة'], both: ['Both', 'كلاهما'], tech: ['Digital', 'رقمي'], physical: ['Physical', 'مادي'],
    b2b: ['Businesses', 'شركات'], b2c: ['Consumers', 'أفراد'], 'not stated': ['Unspecified', 'غير محدّد'],
    product: ['Product', 'المنتج'], process: ['Process', 'العملية'], position: ['Market position', 'الموقع في السوق'],
    paradigm: ['Business model', 'نموذج العمل'], self: ['Self-rating', 'التقييم الذاتي'], review: ['Review', 'المراجعة'],
    dimension: ['Dimension', 'البُعد'], build: ['Build feasibility', 'قابلية التنفيذ'], adoptionRisk: ['Demand risk', 'مخاطر الطلب'],
    needs: ['Resources needed', 'الموارد اللازمة'], assets: ['Resources and feasibility', 'الموارد وقابلية التنفيذ'],
    summary: ['Summary', 'الخلاصة'], understanding: ['The idea', 'الفكرة'], verdict: ['Assessment', 'التقييم'],
    strengths: ['Strengths', 'نقاط القوة'], gaps: ['Open questions', 'أسئلة مفتوحة'], firstStep: ['First step', 'الخطوة الأولى'],
    score: ['Score', 'الدرجة'], meaning: ['What it measures', 'ما يقيسه البُعد'], evidence: ['Evidence', 'الأدلة'],
    comparison: ['Comparison', 'المقارنة'], rationale: ['Rationale', 'سبب الدرجة'], limitations: ['Limitations', 'القيود'],
    improvement: ['Improvement', 'التطوير'], validation: ['Validation', 'طريقة الاختبار'],
    selfAssessmentDifference: ['Difference from self-rating', 'الفرق عن التقييم الذاتي'],
    similar: ['Competitors and alternatives', 'المنافسون والبدائل'], kind: ['Type', 'النوع'],
    direct: ['Direct', 'مباشر'], indirect: ['Indirect', 'غير مباشر'], analog: ['Analogue', 'مثال مشابه'],
    what: ['Offering', 'العرض'], similarity: ['Overlap', 'الشبه'], difference: ['Difference', 'الاختلاف'],
    lesson: ['Takeaway', 'الدرس'], demand: ['Customers and demand', 'العملاء والطلب'],
    customers: ['Customers', 'العملاء'], problem: ['Problem', 'المشكلة'], alternatives: ['Alternatives', 'البدائل'],
    switchingReason: ['Reason to switch', 'دافع التغيير'], test: ['Test', 'الاختبار'],
    requirements: ['Requirements', 'المتطلبات'], control: ['Who controls them', 'من يتحكم بها'],
    access: ['Access', 'إمكانية الوصول'], defensibility: ['Ease of copying', 'سهولة التقليد'], feasibility: ['Feasibility', 'الجدوى'],
    risks: ['Risks', 'المخاطر'], priority: ['Priority', 'الأولوية'], reason: ['Reason', 'السبب'], impact: ['Impact', 'الأثر'],
    mitigation: ['Response', 'طريقة المعالجة'], unknown: ['Uncertainty', 'ما يظل مجهولًا'],
    opportunities: ['Opportunities', 'الفرص'], explanation: ['Details', 'التفاصيل'], actionPlan: ['Action plan', 'خطة العمل'],
    action: ['Action', 'الإجراء'], success: ['Success criterion', 'معيار النجاح'], confidence: ['Confidence', 'الثقة بالتقييم'],
    level: ['Level', 'المستوى'], assumptions: ['Assumptions', 'الافتراضات'], missing: ['Missing inputs', 'المعلومات الناقصة'],
    basis: ['Basis', 'أساس التقييم'], high: ['High', 'مرتفع'], medium: ['Medium', 'متوسط'], low: ['Low', 'منخفض'],
    none: ['No comparisons provided.', 'لا توجد مقارنات في هذا التقرير.'],
    expired: ['Visitor link expired', 'انتهت صلاحية رابط الزائر'],
  };
  const dimensions = ['product', 'process', 'position', 'paradigm'];
  let ar = navigator.language.startsWith('ar');
  let records = [], total = 0, cursor = null, selected = null, detail = null;
  let loading = true, listError = false, detailError = '', tab = 'report', listSequence = 0, detailSequence = 0;
  const t = key => Object.hasOwn(words, key) ? words[key][Number(ar)] : String(key);
  const date = text => new Date(text).toLocaleString(ar ? 'ar' : 'en', { dateStyle: 'medium', timeStyle: 'short' });
  const el = (name, cls, content) => {
    const node = document.createElement(name);
    if (cls) node.className = cls;
    if (content != null) node.textContent = content;
    return node;
  };
  const auto = (name, cls, content) => {
    const node = el(name, cls, content);
    node.dir = 'auto';
    return node;
  };
  const button = (label, handler, cls = '') => {
    const node = el('button', cls, label);
    node.type = 'button';
    node.addEventListener('click', handler);
    return node;
  };
  const notice = key => {
    const node = el('p', 'notice-text', t(key));
    node.setAttribute('role', 'status');
    return node;
  };
  const list = el('aside', 'inbox');
  const article = el('article', 'detail');
  article.tabIndex = -1;
  const title = el('h1');
  const refresh = button('', () => loadList(false), 'refresh');
  const heading = el('div', 'heading');
  heading.append(title, refresh);
  const body = el('div', 'body');
  body.append(list, article);
  archive.replaceChildren(heading, body);

  function field(parent, title, value) {
    if (value == null || value === '' || (Array.isArray(value) && !value.length)) return;
    const row = el('div', 'field');
    row.append(auto('div', 'label', title));
    if (Array.isArray(value)) {
      const ul = el('ul');
      for (const item of value) ul.append(auto('li', '', item));
      row.append(ul);
    } else {
      row.append(auto('div', 'answer', value));
    }
    parent.append(row);
  }
  function section(parent, key, open) {
    const block = el('details');
    block.open = open;
    block.append(el('summary', '', t(key)));
    parent.append(block);
    return block;
  }
  function renderAnswers(input) {
    const overview = section(article, 'overview', true);
    for (const key of ['industry', 'competitors', 'context', 'offer', 'market', 'form', 'unit']) {
      const value = input.idea[key];
      if (value) field(overview, t(key), ['context', 'offer', 'market', 'form'].includes(key) ? t(value) : value);
    }
    for (const dim of dimensions) {
      const group = section(article, dim, dim === 'product');
      for (const item of input.answers.filter(a => a.dimension === dim)) field(group, item.question, item.answer);
    }
    const group = section(article, 'assets', false);
    for (const key of ['build', 'adoptionRisk']) {
      if (input.feasibility?.[key] != null) field(group, t(key), input.feasibility[key] + '/100');
    }
    field(group, t('needs'), input.assets?.needs);
    for (const item of input.assets?.answers || []) field(group, item.question, item.answer);
  }
  function reportFields(parent, item) {
    for (const [key, value] of Object.entries(item)) {
      if (['title', 'name', 'goal'].includes(key)) continue;
      field(parent, t(key), ['priority', 'level', 'kind'].includes(key) ? t(value) : value);
    }
  }
  function renderReport(report) {
    if (!report) {
      article.append(notice(detail.status === 'failed' ? 'unavailable' : 'pending'));
      return;
    }
    reportFields(section(article, 'summary', true), report.summary);
    for (const dim of dimensions) reportFields(section(article, dim, false), report.dims[dim]);
    for (const key of ['similar', 'demand', 'assets', 'risks', 'opportunities', 'actionPlan', 'confidence']) {
      const block = section(article, key, false);
      if (Array.isArray(report[key])) {
        if (!report[key].length) block.append(el('p', '', t('none')));
        for (const item of report[key]) {
          block.append(auto('h3', '', item.name || item.title || item.goal));
          reportFields(block, item);
        }
      } else reportFields(block, report[key]);
    }
  }
  function renderDetail() {
    body.classList.toggle('selected', Boolean(selected));
    article.replaceChildren();
    if (!selected) {
      article.append(notice(loading ? 'loading' : 'select'));
      return;
    }
    article.append(button(t('back'), () => {
      selected = null;
      detail = null;
      detailSequence++;
      renderDetail();
      list.querySelector('[aria-current]')?.focus();
      markSelection();
    }, 'back'));
    if (detailError) {
      article.append(notice(detailError), button(t('retry'), () => openRecord(selected)));
      return;
    }
    if (!detail) {
      article.append(notice('loading'));
      return;
    }
    const { report, input, createdAt, visitorLinkExpired } = detail;
    const meta = el('p', 'meta', date(createdAt) + (visitorLinkExpired ? ' · ' + t('expired') : ''));
    article.append(meta, auto('h2', '', input.idea.title), auto('p', 'description', input.idea.description));
    const scores = el('table');
    const header = scores.createTHead().insertRow();
    for (const key of ['dimension', 'self', 'review']) header.append(el('th', '', t(key)));
    const rows = scores.createTBody();
    for (const dim of dimensions) {
      const row = rows.insertRow();
      const label = el('th', '', t(dim));
      label.scope = 'row';
      row.append(label, el('td', '', input.selfScores[dim] + '/100'),
        el('td', '', report ? report.dims[dim].score + '/100' : '—'));
    }
    const tabs = el('div', 'tabs');
    for (const key of ['report', 'answers']) {
      const toggle = button(t(key), () => {
        if (key === tab) return;
        tab = key;
        renderDetail();
        article.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
      });
      toggle.setAttribute('aria-pressed', String(tab === key));
      tabs.append(toggle);
    }
    article.append(scores, tabs);
    if (tab === 'answers') renderAnswers(input);
    else renderReport(report);
  }
  function markSelection() {
    for (const row of list.querySelectorAll('[data-id]')) {
      if (selected === row.dataset.id) row.setAttribute('aria-current', 'true');
      else row.removeAttribute('aria-current');
    }
  }
  function renderList() {
    const offset = list.scrollTop;
    list.replaceChildren();
    list.append(el('h2', 'count', t('submissions') + ' (' + total + ')'));
    for (const item of records) {
      const row = button('', () => openRecord(item.jobId), 'row');
      row.dataset.id = item.jobId;
      const meta = el('div', 'meta');
      meta.append(el('span', '', date(item.createdAt)), el('span', 'status ' + item.status, t(item.status)));
      row.append(auto('strong', '', item.title), meta);
      list.append(row);
    }
    if (loading) list.append(notice('loading'));
    else if (listError) list.append(notice('error'), button(t('retry'), () => loadList(Boolean(cursor)), 'more'));
    else if (cursor) list.append(button(t('more'), () => loadList(true), 'more'));
    else if (!records.length) list.append(notice('empty'));
    markSelection();
    list.scrollTop = offset;
    refresh.disabled = loading;
  }
  async function get(path) {
    const response = await fetch(path, { cache: 'no-store', credentials: 'same-origin', redirect: 'error' });
    if (response.status === 401 || response.status === 403) {
      archive.replaceChildren();
      location.replace('/owner');
      throw new Error('forbidden');
    }
    if (!response.ok) throw new Error(response.status === 404 ? 'vanished' : 'error');
    return response.json();
  }
  async function openRecord(id, keepTab = false) {
    const sequence = ++detailSequence;
    selected = id;
    detail = null;
    detailError = '';
    markSelection();
    renderDetail();
    if (small.matches) window.scrollTo(0, 0);
    article.focus({ preventScroll: true });
    try {
      const record = await get(base + '/' + encodeURIComponent(id));
      if (sequence !== detailSequence) return;
      detail = record;
      if (!keepTab) tab = record.report ? 'report' : 'answers';
    } catch (e) {
      if (sequence !== detailSequence) return;
      detailError = e.message === 'vanished' ? 'vanished' : 'error';
    }
    renderDetail();
  }
  async function loadList(more) {
    const sequence = ++listSequence;
    loading = true;
    listError = false;
    renderList();
    try {
      const page = await get(base + (more ? '?cursor=' + encodeURIComponent(cursor) : ''));
      if (sequence !== listSequence) return;
      total = page.total;
      records = more ? records.concat(page.items) : page.items;
      cursor = page.nextCursor;
      if (!more && selected) openRecord(selected, true);
      else if (!small.matches && !selected && records.length) openRecord(records[0].jobId);
    } catch {
      if (sequence !== listSequence) return;
      listError = true;
    }
    loading = false;
    renderList();
    if (!selected) renderDetail();
  }
  function render() {
    document.documentElement.lang = ar ? 'ar' : 'en';
    document.documentElement.dir = ar ? 'rtl' : 'ltr';
    title.textContent = t('archive');
    document.title = t('archive') + ' · RadVerity';
    language.textContent = ar ? 'English' : 'عربي';
    document.querySelector('#signout').textContent = t('signout');
    refresh.textContent = t('refresh');
    renderList();
    renderDetail();
  }
  language.addEventListener('click', () => { ar = !ar; render(); });
  window.addEventListener('pagehide', () => {
    detailSequence++;
    listSequence++;
    records = [];
    detail = null;
    archive.replaceChildren();
    list.replaceChildren();
    article.replaceChildren();
  });
  window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
  render();
  loadList(false);
})();
