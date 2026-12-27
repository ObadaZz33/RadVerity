import { centered, ENCODER, predict, softmax, WIDTH } from '../cloudflare/head.js';

// Quantize each learned row separately for a small, portable worker artifact.
function quantize(row, limit = 127) {
  const scale = Math.max(1e-12, ...row.map(Math.abs)) / limit;
  return { scale, values: Array.from(row, (value) => Math.round(value / scale)) };
}

export function fit(samples) {
  const labels = Array.from(new Set(samples.map((s) => s.label))).sort();
  const center = Array(WIDTH).fill(0);
  for (const s of samples) {
    for (let j = 0; j < WIDTH; j++) center[j] += s.vector[j] / samples.length;
  }
  const train = samples.map((s) => ({ target: labels.indexOf(s.label), x: centered(s.vector, center) }));
  const rows = labels.map(() => new Float64Array(WIDTH));
  const gradient = rows.map(() => new Float64Array(WIDTH));

  // Full-batch gradient descent on cross-entropy with L2 regularization.
  for (let step = 0; step < 120; step++) {
    for (const g of gradient) g.fill(0);
    for (const { target, x } of train) {
      const scores = rows.map((row) => {
        let sum = 0;
        for (let j = 0; j < WIDTH; j++) sum += row[j] * x[j];
        return sum;
      });
      const p = softmax(scores);
      for (let k = 0; k < labels.length; k++) {
        const delta = p[k] - Number(k === target);
        for (let j = 0; j < WIDTH; j++) gradient[k][j] += delta * x[j];
      }
    }
    for (let k = 0; k < labels.length; k++) {
      for (let j = 0; j < WIDTH; j++) {
        rows[k][j] -= 16 * (gradient[k][j] / samples.length + 0.0004 * rows[k][j]);
      }
    }
  }
  return {
    encoder: ENCODER,
    labels,
    samples: samples.length,
    threshold: 0,
    center: quantize(center, 32767),
    rows: rows.map((row) => quantize(row)),
  };
}

export function trainHead(samples) {
  // Select the threshold using only out-of-fold predictions on training data.
  const observations = [];
  for (let fold = 0; fold < 4; fold++) {
    const m = fit(samples.filter((_, i) => i % 4 !== fold));
    samples.forEach(({ vector, label }, i) => {
      if (i % 4 === fold) observations.push({ expected: label, ...predict(m, vector) });
    });
  }
  const model = fit(samples);
  model.threshold = 1;
  for (const t of [0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95]) {
    const issued = observations.filter((o) => o.label !== 'other' && o.share >= t);
    const correct = issued.filter((o) => o.label === o.expected).length;
    if (issued.length >= 20 && correct / issued.length >= 0.97) {
      model.threshold = t;
      break;
    }
  }
  if (model.threshold === 1) throw new Error('No threshold met the precision target');
  return model;
}
