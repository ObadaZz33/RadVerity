import model from '../training/weights.json' with { type: 'json' };
import { features } from '../training/features.js';

export const notes = {
  retail: {
    en: 'If relevant, test the location with a temporary stall. Count passersby, paying customers and margin before committing to rent.',
    ar: 'إذا ناسب الفكرة، اختبر الموقع ببسطة مؤقتة. احسب عدد المارة والمشترين وهامش الربح قبل الالتزام بالإيجار.',
  },
  marketplace: {
    en: 'If relevant, recruit both sides in one niche and match them manually. Count completed deals and record where matches fail.',
    ar: 'إذا ناسب الفكرة، اجمع الطرفين ضمن فئة واحدة ونسّق الصفقات يدويًا. احسب الصفقات المكتملة وسجّل أسباب تعثّر الباقي.',
  },
  software: {
    en: 'If relevant, compare one workflow with the existing tool. Track time and errors, then ask who can approve a paid pilot.',
    ar: 'إذا ناسب الفكرة، جرّب مهمة واحدة وقارن الوقت والأخطاء بالطريقة الحالية. حدّد من يملك صلاحية الموافقة على تجربة مدفوعة.',
  },
  delivery: {
    en: 'If relevant, agree on handoffs and responsibility for delays. Compare a shared route with separate trips on cost per order and late arrivals.',
    ar: 'إذا ناسب الفكرة، اتفق على نقاط التسليم ومسؤولية التأخير. قارن تكلفة الطلب وحالات التأخير في رحلة مشتركة ورحلات منفصلة.',
  },
  subscription: {
    en: 'If relevant, test voluntary renewal at the intended price. Track who pays again and why others cancel after the first cycle.',
    ar: 'إذا ناسب الفكرة، اختبر تجديد الاشتراك طوعًا بالسعر المقترح. سجّل من يدفع مجددًا ولماذا ينسحب الباقون بعد الدورة الأولى.',
  },
};

export function classify(description) {
  const scores = model.labels.map(() => 0);
  const support = model.labels.map(() => 0);
  for (const word of features(description)) {
    if (!Object.hasOwn(model.weights, word)) continue;
    const row = model.weights[word];
    const best = Math.max(...row);
    for (let i = 0; i < row.length; i++) {
      scores[i] += row[i];
      if (row[i] === best) support[i]++;
    }
  }
  const winner = scores.indexOf(Math.max(...scores));
  const share = 1 / scores.reduce((sum, value) => sum + Math.exp(value - scores[winner]), 0);
  if (support[winner] < 2 || share < 0.75) return 'other';
  return model.labels[winner];
}

export function coachingNote(input) {
  const label = classify(input?.idea?.description);
  return notes[label]?.[input?.language === 'ar' ? 'ar' : 'en'] || '';
}
