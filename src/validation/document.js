import { ValidationError } from '../errors/index.js';
import { ERROR_CODES } from '../errors/codes.js';
import { SEARCH_FIELDS, DEFAULT_LIMITS } from '../config/constants.js';
import { IssueCollector, formatIssues } from './issues.js';

/**
 * Validation of parsed documents and CLI/API options.
 * Every exported validator returns its input on success and throws a
 * ValidationError with a structured `issues` detail on failure.
 */

const HTTP_URL = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;

export function isValidHttpUrl(value) {
  if (typeof value !== 'string' || !HTTP_URL.test(value)) return false;
  try {
    const url = new URL(value);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname.length > 0;
  } catch {
    return false;
  }
}

function throwIfErrors(collector, message, code) {
  if (collector.hasErrors) {
    throw new ValidationError(`${message}: ${formatIssues(collector.errors)}`, { issues: collector.toJSON() }, code);
  }
}
