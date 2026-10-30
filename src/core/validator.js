/**
 * Backward-compatible validator facade over src/validation/document.js.
 * Canonical validators collect all issues and throw coded ValidationError
 * values; this module keeps the original core import path working.
 */

const HTTP_URL = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;

export function isValidHttpUrl(value) {
  return typeof value === 'string' && HTTP_URL.test(value);
}

export function validateDocument(doc, { requireSources = true } = {}) {
  assertPlainObject(doc, 'doc');
  const issues = [];
  const requiredStrings = ['title', 'updatedAt', 'column', 'summary', 'body', 'category'];
  for (const key of requiredStrings) {
    if (typeof doc[key] !== 'string' || !doc[key].trim()) {
      issues.push({ field: key, message: 'must be a non-empty string' });
    }
  }
  if (!Array.isArray(doc.entries)) {
    issues.push({ field: 'entries', message: 'must be an array' });
  } else {
    if (requireSources && doc.entries.length === 0) {
      issues.push({ field: 'entries', message: 'must contain at least one entry' });
    }
    doc.entries.forEach((entry, index) => {
      if (!entry || typeof entry !== 'object') {
        issues.push({ field: `entries[${index}]`, message: 'must be an object' });
        return;
      }
      if (typeof entry.headline !== 'string' || !entry.headline.trim()) {
        issues.push({ field: `entries[${index}].headline`, message: 'must be a non-empty string' });
      }
      if (!isValidHttpUrl(entry.url)) {
        issues.push({ field: `entries[${index}].url`, message: 'must be a valid http(s) URL' });
      }
    });
  }
  if (issues.length > 0) {
    throw new ValidationError('Document validation failed', { file: doc.file, issues });
  }
  return doc;
}

export function validateSearchOptions(options = {}) {
  assertPlainObject(options, 'options');
  const issues = [];
  if (options.query !== undefined && typeof options.query !== 'string') {
    issues.push({ field: 'query', message: 'must be a string' });
  }
  if (options.limit !== undefined && (!Number.isSafeInteger(options.limit) || options.limit < 1)) {
    issues.push({ field: 'limit', message: 'must be a positive integer' });
  }
  if (options.offset !== undefined && (!Number.isSafeInteger(options.offset) || options.offset < 0)) {
    issues.push({ field: 'offset', message: 'must be a non-negative integer' });
  }
  if (options.field !== undefined && !['all', 'title', 'summary', 'body', 'headline', 'url'].includes(options.field)) {
    issues.push({ field: 'field', message: 'unsupported search field' });
  }
  if (issues.length > 0) {
    throw new ValidationError('Invalid search options', { issues });
  }
  return options;
}

export function validateCorpusOptions(options = {}) {
  assertPlainObject(options, 'options');
  assertArray(options.files ?? [], 'files');
  if (options.maxDocuments !== undefined && (!Number.isSafeInteger(options.maxDocuments) || options.maxDocuments < 1)) {
    throw new ValidationError('maxDocuments must be a positive integer', { field: 'maxDocuments' });
  }
  return options;
}
