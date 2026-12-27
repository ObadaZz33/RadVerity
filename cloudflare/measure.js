// Only add a proposed measurement, never an observed outcome or a score.
const checks = {
  retail: {
    covered: /(?:passersby|foot traffic|walk-ins|المار[ةه]|المارين|العابرين)/iu,
    en: 'For a physical location, count passersby and paying customers during the same hours at each candidate site.',
    ar: 'عند اختبار موقع للبيع، احسب عدد المارّة وعدد من اشتروا في الساعات نفسها في كل موقع مرشّح.',
  },
  marketplace: {
    covered:
      /(?:completed (?:bookings|transactions|matches|deals)|صفقات مكتملة|الصفقات المكتملة|الحجوزات المكتملة)/iu,
    en: 'For a marketplace, count completed transactions on both sides and record why each unsuccessful match fell through.',
    ar: 'في سوق يربط طرفين، احسب عدد الصفقات المكتملة وسجّل سبب تعثّر كل محاولة لم تكتمل.',
  },
  software: {
    covered: /(?:time|minutes|دقائق|الوقت|الزمن)/iu,
    en: 'For a workflow tool, time the same task with and without it and count errors in both runs.',
    ar: 'إذا كانت الأداة تختصر مهمة، قِس وقت المهمة نفسها مع الأداة وبدونها واحسب الأخطاء في الحالتين.',
  },
  delivery: {
    covered: /(?:cost per (?:order|delivery)|تكلفة (?:كل )?(?:الطلب|طلب|التوصيل لكل طلب))/iu,
    en: 'For shared routes, agree on responsibility for delays first, then compare cost per order and late arrivals with separate trips.',
    ar: 'للتوصيل المشترك، اتفقوا أولًا على مسؤولية التأخير ثم قارنوا تكلفة كل طلب وعدد حالات التأخير بالرحلات المنفصلة.',
  },
  subscription: {
    covered:
      /(?:paid renewal|renew.{0,36}(?:price|pay|paid)|pay (?:for )?(?:a )?(?:second|another|next)|(?:تجديد|يجدد|يجدّد).{0,40}(?:بالسعر|مدفوع|يدفع)|يدفع.{0,35}(?:التجديد|مرة ثانية|مرة أخرى))/iu,
    en: 'For a subscription, offer an optional renewal at the intended price. Count how many people pay for another cycle and ask the others why they decline.',
    ar: 'للاشتراك، اعرض تجديدًا اختياريًا بالسعر المقترح. احسب عدد من يدفعون لدورة أخرى واسأل الباقين عن سبب عدم التجديد.',
  },
};

export function addMeasure(response, choice) {
  if (
    !choice ||
    !Number.isFinite(choice.share) ||
    choice.share < 0.7 ||
    !Object.hasOwn(checks, choice.label)
  ) {
    return response;
  }
  const check = checks[choice.label];
  const serialized = typeof response === 'string';
  let draft = response;
  if (serialized) {
    try {
      draft = JSON.parse(response);
    } catch {
      return response;
    }
  }
  const test = draft?.demand?.test;
  if (typeof test !== 'string' || !test.trim() || check.covered.test(test)) return response;
  const note = check[choice.language === 'ar' ? 'ar' : 'en'];
  const updated = test.trimEnd() + '\n\n' + note;
  if (test.includes(note) || updated.length > 8000) return response;
  const result = { ...draft, demand: { ...draft.demand, test: updated } };
  return serialized ? JSON.stringify(result) : result;
}
