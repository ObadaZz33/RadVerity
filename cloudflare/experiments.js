import model from './experiment-model.json' with { type: 'json' };
import { ENCODER, predict } from './head.js';
import { notes } from '../worker/coaching.js';

const known = new Set(Object.values(notes).flatMap((pair) => [pair.en, pair.ar]));
const utf8 = new TextEncoder();

// The existing site may include a lexical hint. Replace it only after successful
// inference, matching complete allowlisted lines in the system message alone.
export async function selectExperiment(ai, messages, timeoutMs = 3500) {
  let input;
  try {
    input = JSON.parse(messages[1].content);
  } catch {
    return { messages, cost: 0 };
  }
  const description = input?.idea?.description;
  if (typeof description !== 'string' || !description.trim() || description.length > 1600) {
    return { messages, cost: 0 };
  }

  // A short description costs under 8 neurons even at one token per UTF-8 byte.
  // Reserve that amount for timeouts or missing usage. The site's daily limiter
  // already reserves 1,320 neurons for the complete request before this call.
  let cost = 8;
  let timer;
  try {
    const result = await Promise.race([
      ai.run(ENCODER, { text: [description] }),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('Embedding timeout')), timeoutMs);
      }),
    ]);
    const observed = result?.usage?.neurons;
    if (Number.isFinite(observed) && observed > 0) cost = observed;
    const { label, share } = predict(model, result.data[0]);
    const note = notes[label]?.[input.language === 'ar' ? 'ar' : 'en'];
    const system = messages[0].content.split('\n').filter((line) => !known.has(line));
    if (note) system.splice(Math.max(system.length - 1, 0), 0, note);
    const content = system.join('\n');
    if (utf8.encode(content + messages[1].content).length > 18500) return { messages, cost };
    return {
      messages: [{ role: 'system', content }, messages[1]],
      cost,
      choice: { label, share, language: input.language },
    };
  } catch {
    // A failure of the optional selector must not interrupt the primary analysis.
    return { messages, cost };
  } finally {
    clearTimeout(timer);
  }
}
