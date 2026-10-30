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
  assertNonEmptyString(line, 'line');
  assertNonEmptyString(prefix, 'prefix');
  const trimmed = line.trim();
  if (!trimmed.startsWith(prefix)) {
    throw new ValidationError('line does not start with the expected prefix', {
      field: 'line',
      prefix,
    }, ERROR_CODES.INVALID_ARGUMENT);
  }
  return trimmed.slice(prefix.length).trim();
}

export function lineNumberAt(lines, index) {
  assertArray(lines, 'lines');
  assertNonNegativeInteger(index, 'index');
  if (index >= lines.length) {
    throw new ValidationError('line index is outside lines', {
      field: 'index',
      index,
      length: lines.length,
    }, ERROR_CODES.INVALID_ARGUMENT);
  }
  return index + 1;
}
