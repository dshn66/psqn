import { ValidationError } from '../errors/index.js';
import { ERROR_CODES } from '../errors/codes.js';

/**
 * Boundary validation helpers shared by core, validation and CLI modules.
 * Failures are typed ValidationError values with a stable INVALID_ARGUMENT code.
 */

function fail(message, field, code = ERROR_CODES.INVALID_ARGUMENT) {
  throw new ValidationError(message, field ? { field } : undefined, code);
}

export function assertNonEmptyString(value, name = 'value') {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${name} must be a non-empty string`);
  }
  return value;
}

export function assertPlainObject(value, name = 'value') {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(`${name} must be a plain object`);
  }
  return value;
}

export function assertPositiveInteger(value, name = 'value') {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new RangeError(`${name} must be a positive safe integer`);
  }
  return value;
}

export function assertNonNegativeInteger(value, name = 'value') {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative safe integer`);
  }
  return value;
}

export function assertArray(value, name = 'value') {
  if (!Array.isArray(value)) {
    throw new TypeError(`${name} must be an array`);
  }
  return value;
}

export function clampInteger(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}
