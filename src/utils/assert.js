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
    fail(`${name} must be a non-empty string`, name);
  }
  return value;
}

export function assertPlainObject(value, name = 'value') {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    fail(`${name} must be a plain object`, name);
  }
  return value;
}

export function assertPositiveInteger(value, name = 'value') {
  if (!Number.isSafeInteger(value) || value < 1) {
    fail(`${name} must be a positive safe integer`, name);
  }
  return value;
}

export function assertNonNegativeInteger(value, name = 'value') {
  if (!Number.isSafeInteger(value) || value < 0) {
    fail(`${name} must be a non-negative safe integer`, name);
  }
  return value;
}

export function assertArray(value, name = 'value') {
  if (!Array.isArray(value)) {
    fail(`${name} must be an array`, name);
  }
  return value;
}

export function clampInteger(value, min, max, fallback) {
  if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || min > max) {
    fail('clampInteger bounds must be integers with min <= max');
  }
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}
