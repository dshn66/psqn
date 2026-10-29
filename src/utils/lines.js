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
  assertArray(lines, 'lines');
  assertNonEmptyString(prefix, 'prefix');
  assertNonNegativeInteger(start, 'start');
  for (let i = start; i < lines.length; i += 1) {
    if (typeof lines[i] !== 'string') {
      throw new ValidationError('lines entries must be strings', {
        field: `lines[${i}]`,
      }, ERROR_CODES.INVALID_ARGUMENT);
    }
    if (lines[i].trim().startsWith(prefix)) return i;
  }
  return -1;
}

export function collectParagraphs(lines, start, end) {
  assertArray(lines, 'lines');
  assertNonNegativeInteger(start, 'start');
  assertNonNegativeInteger(end, 'end');
  if (end < start || end > lines.length) {
    throw new ValidationError('collectParagraphs range is outside lines', {
      field: 'range',
      start,
      end,
      length: lines.length,
    }, ERROR_CODES.INVALID_ARGUMENT);
  }
  for (let i = start; i < end; i += 1) {
    if (typeof lines[i] !== 'string') {
      throw new ValidationError('lines entries must be strings', {
        field: `lines[${i}]`,
      }, ERROR_CODES.INVALID_ARGUMENT);
    }
  }
  return lines.slice(start, end).map((line) => line.trim()).filter(Boolean).join('\n');
}

export function stripPrefix(line, prefix) {
  return line.trim().slice(prefix.length).trim();
}

export function lineNumberAt(lines, index) {
  return index + 1;
}
