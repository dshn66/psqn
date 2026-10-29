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

export function validateDocument(doc, { requireSources = true } = {}) {
  if (doc === null || typeof doc !== 'object' || Array.isArray(doc)) {
    throw new ValidationError('Document must be a plain object', { issues: [{ field: 'doc', message: 'must be a plain object', code: ERROR_CODES.VALIDATION_FAILED, severity: 'error' }] });
  }
  const collector = new IssueCollector();
  const requiredStrings = ['title', 'updatedAt', 'column', 'summary', 'body', 'category'];
  for (const key of requiredStrings) {
    if (typeof doc[key] !== 'string' || !doc[key].trim()) {
      collector.error(key, 'must be a non-empty string');
    }
  }
  if (!Array.isArray(doc.entries)) {
    collector.error('entries', 'must be an array');
  } else {
    if (requireSources && doc.entries.length === 0) {
      collector.error('entries', 'must contain at least one entry');
    }
    const seenUrls = new Map();
    doc.entries.forEach((entry, index) => {
      const prefix = `entries[${index}]`;
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
        collector.error(prefix, 'must be an object');
        return;
      }
      if (typeof entry.headline !== 'string' || !entry.headline.trim()) {
        collector.error(`${prefix}.headline`, 'must be a non-empty string');
      }
      if (!isValidHttpUrl(entry.url)) {
        collector.error(`${prefix}.url`, 'must be a valid http(s) URL');
      } else if (seenUrls.has(entry.url)) {
        collector.warning(`${prefix}.url`, `duplicate of entries[${seenUrls.get(entry.url)}].url`);
      } else {
        seenUrls.set(entry.url, index);
      }
      if (entry.line !== undefined && (!Number.isSafeInteger(entry.line) || entry.line < 1)) {
        collector.error(`${prefix}.line`, 'must be a positive integer');
      }
    });
  }
  throwIfErrors(collector, 'Document validation failed', ERROR_CODES.VALIDATION_FAILED);
  return doc;
}

export function validateSearchOptions(options = {}, config = undefined) {
  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    throw new ValidationError('Search options must be a plain object', { issues: [{ field: 'options', message: 'must be a plain object', code: ERROR_CODES.INVALID_SEARCH_OPTIONS, severity: 'error' }] }, ERROR_CODES.INVALID_SEARCH_OPTIONS);
  }
  const collector = new IssueCollector(ERROR_CODES.INVALID_SEARCH_OPTIONS);
  if (options.query !== undefined && typeof options.query !== 'string') {
    collector.error('query', 'must be a string');
  }
  if (options.limit !== undefined && (!Number.isSafeInteger(options.limit) || options.limit < 1)) {
    collector.error('limit', 'must be a positive integer');
  }
  if (options.offset !== undefined && (!Number.isSafeInteger(options.offset) || options.offset < 0)) {
    collector.error('offset', 'must be a non-negative integer');
  }
  if (options.field !== undefined && !SEARCH_FIELDS.includes(options.field)) {
    collector.error('field', `unsupported search field; expected one of ${SEARCH_FIELDS.join(', ')}`);
  }
  if (options.excerptLength !== undefined && (!Number.isSafeInteger(options.excerptLength) || options.excerptLength < 1)) {
    collector.error('excerptLength', 'must be a positive integer');
  }
  const maxLimit = config?.limits?.maxSearchResults ?? DEFAULT_LIMITS.maxSearchResults;
  if (options.limit !== undefined && options.limit > maxLimit) {
    collector.warning('limit', `exceeds configured maxSearchResults (${maxLimit}); will be clamped`);
  }
  throwIfErrors(collector, 'Invalid search options', ERROR_CODES.INVALID_SEARCH_OPTIONS);
  return options;
}

export function validateCorpusOptions(options = {}) {
  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    throw new ValidationError('Corpus options must be a plain object', { issues: [{ field: 'options', message: 'must be a plain object', code: ERROR_CODES.INVALID_CORPUS_OPTIONS, severity: 'error' }] }, ERROR_CODES.INVALID_CORPUS_OPTIONS);
  }
  const collector = new IssueCollector(ERROR_CODES.INVALID_CORPUS_OPTIONS);
  if (options.files !== undefined) {
    if (!Array.isArray(options.files)) {
      collector.error('files', 'must be an array');
    } else {
      options.files.forEach((file, index) => {
        if (typeof file !== 'string' || !file.trim()) {
          collector.error(`files[${index}]`, 'must be a non-empty string');
        }
      });
    }
  }
  if (options.maxDocuments !== undefined && (!Number.isSafeInteger(options.maxDocuments) || options.maxDocuments < 1)) {
    collector.error('maxDocuments', 'must be a positive integer');
  }
  if (options.maxBytes !== undefined && (!Number.isSafeInteger(options.maxBytes) || options.maxBytes < 1)) {
    collector.error('maxBytes', 'must be a positive integer');
  }
  if (options.strict !== undefined && typeof options.strict !== 'boolean') {
    collector.error('strict', 'must be a boolean');
  }
  if (options.recursive !== undefined && typeof options.recursive !== 'boolean') {
    collector.error('recursive', 'must be a boolean');
  }
  throwIfErrors(collector, 'Invalid corpus options', ERROR_CODES.INVALID_CORPUS_OPTIONS);
  return options;
}
