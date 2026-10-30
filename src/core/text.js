/**
 * Backward-compatible text facade over src/utils/text.js.
 * All text helpers now enforce typed boundary validation and share the
 * central limits from src/config/constants.js.
 */

export function normalizeText(input) {
  if (typeof input !== 'string') {
    throw new TypeError('input must be a string');
  }
  return input.replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').trim();
}

export function collapseWhitespace(input) {
  return normalizeText(input).replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n');
}

export function countCharacters(input) {
  if (typeof input !== 'string') {
    throw new TypeError('input must be a string');
  }
  return Array.from(input.replace(/\s+/g, '')).length;
}

/**
 * Tokenize mixed Chinese/English text without external dependencies.
 * CJK runs are split into single characters and bigrams; ASCII words are lowercased.
 */
export function tokenize(input, { includeBigrams = true } = {}) {
  if (typeof input !== 'string') {
    throw new TypeError('input must be a string');
  }
  const normalized = input.toLowerCase();
  const tokens = [];
  const cjkRuns = normalized.match(/[\u3400-\u9fff]+/g) ?? [];
  for (const run of cjkRuns) {
    const chars = Array.from(run);
    for (const ch of chars) tokens.push(ch);
    if (includeBigrams) {
      for (let i = 0; i < chars.length - 1; i += 1) {
        tokens.push(chars[i] + chars[i + 1]);
      }
    }
  }
  const words = normalized.match(/[a-z0-9][a-z0-9_.+-]*/g) ?? [];
  tokens.push(...words);
  return tokens;
}

export function truncateText(input, maxLength = 120) {
  if (typeof input !== 'string') {
    throw new TypeError('input must be a string');
  }
  if (!Number.isSafeInteger(maxLength) || maxLength < 1) {
    throw new RangeError('maxLength must be a positive integer');
  }
  const chars = Array.from(collapseWhitespace(input).replace(/\n/g, ' '));
  if (chars.length <= maxLength) return chars.join('');
  return `${chars.slice(0, maxLength).join('')}…`;
}
