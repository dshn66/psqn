import { ValidationError } from './errors.js';
import { ERROR_CODES } from './error-codes.js';
import { SEARCH_FIELDS, DEFAULT_LIMITS } from './constants.js';
import { IssueCollector, formatIssues } from './issues.js';
import { isValidHttpUrl } from './url.js';

export { isValidHttpUrl };

/**
 * Validation of parsed documents and CLI/API options.
 * Every exported validator returns its input on success and throws a
 * ValidationError with a structured `issues` detail on failure.
 */

function throwIfErrors(collector, message, code) {
  if (collector.hasErrors) {
    throw new ValidationError(`${message}: ${formatIssues(collector.errors)}`, { issues: collector.toJSON() }, code);
  }
}

