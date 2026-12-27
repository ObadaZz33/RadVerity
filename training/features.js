// Binary word presence keeps a repeated term from dominating the suggestion.
const skip = new Set('the with and for our from this their them all one في من علي عن الي مع او كل هذا هذه التي ان هو هي ضمن عند'.split(' '));
export function features(text) {
  const words = String(text || '').slice(0, 1600).normalize('NFKC')
    .toLowerCase().replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي')
    .replace(/[\u0640\u064b-\u065f\u0670]/g, '').match(/[\p{L}\p{N}]+/gu) || [];
  return [...new Set(words.map(word => word
    .replace(/^(?:وال|بال|لل|ال)(?=[\u0621-\u064a]{3})/, '')
    .replace(/^([a-z]{4,})s$/, '$1')
  ).filter(word => word.length >= 3 && !skip.has(word)))];
}
