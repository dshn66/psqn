import { ValidationError } from './errors.js';
import { assertArray, assertPlainObject } from '../utils/assert.js';

/**
 * Validation of parsed documents and CLI options.
 */

const HTTP_URL = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;

export function isValidHttpUrl(value) {
  return typeof value === 'string' && HTTP_URL.test(value);
}

