// Multilingual text representation from Workers AI, followed by a supervised linear head.
export const ENCODER = '@cf/qwen/qwen3-embedding-0.6b';
export const WIDTH = 1024;

export function centered(vector, center) {
  if (
    !Array.isArray(vector) ||
    vector.length !== WIDTH ||
    !vector.every(Number.isFinite) ||
    !vector.some((v) => v !== 0)
  ) {
    throw new Error('Invalid embedding');
  }
  const x = vector.map((value, i) => value - center[i]);
  const norm = Math.hypot(...x);
  if (norm < 1e-8) throw new Error('No signal');
  return x.map((value) => value / norm);
}

export function softmax(scores) {
  const max = Math.max(...scores);
  const scaled = scores.map((s) => Math.exp(s - max));
  const sum = scaled.reduce((a, b) => a + b);
  return scaled.map((s) => s / sum);
}

export function predict(model, vector) {
  const x = centered(
    vector,
    model.center.values.map((v) => v * model.center.scale),
  );
  const scores = model.rows.map((row) => {
    let dot = 0;
    for (let j = 0; j < WIDTH; j++) dot += x[j] * row.values[j];
    return dot * row.scale;
  });
  const shares = softmax(scores);
  const share = Math.max(...shares);
  const winner = model.labels[shares.indexOf(share)];
  return { label: share >= model.threshold ? winner : 'other', share };
}
