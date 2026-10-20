/**
 * Text normalization and tokenization helpers.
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
