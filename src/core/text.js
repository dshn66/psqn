/**
 * Text normalization and tokenization helpers.
 */

export function normalizeText(input) {
  if (typeof input !== 'string') {
    throw new TypeError('input must be a string');
  }
  return input.replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').trim();
}

