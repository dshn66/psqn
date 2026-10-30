/**
 * Backward-compatible validator facade over src/validation/document.js.
 * Canonical validators collect all issues and throw coded ValidationError
 * values; this module keeps the original core import path working.
 */

export {
  isValidHttpUrl,
  validateDocument,
  validateSearchOptions,
  validateCorpusOptions,
} from '../validation/document.js';
