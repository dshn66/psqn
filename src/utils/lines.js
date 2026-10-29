import { ValidationError } from '../errors/index.js';
import { ERROR_CODES } from '../errors/codes.js';
import { assertNonEmptyString, assertArray, assertNonNegativeInteger } from './assert.js';

/**
 * Line-oriented parsing helpers shared by the document parser and validators.
 * Invalid input fails fast with a coded ValidationError instead of returning
 * sentinel values that hide malformed documents.
 */

export function splitLines(normalizedText) {
  assertNonEmptyString(normalizedText, 'normalizedText');
  return normalizedText.split('\n');
}

export function findLineWithPrefix(lines, prefix, start = 0) {
  if (!Array.isArray(lines) || typeof prefix !== 'string' || prefix.length === 0) {
    return -1;
  }
  for (let i = Math.max(0, start); i < lines.length; i += 1) {
    if (typeof lines[i] === 'string' && lines[i].trim().startsWith(prefix)) return i;
  }
  return -1;
}

export function collectParagraphs(lines, start, end) {
  if (!Array.isArray(lines) || start < 0 || end > lines.length || end < start) {
    return '';
  }
  return lines.slice(start, end).map((line) => line.trim()).filter(Boolean).join('\n');
}

export function stripPrefix(line, prefix) {
  return line.trim().slice(prefix.length).trim();
}

export function lineNumberAt(lines, index) {
  return index + 1;
}
