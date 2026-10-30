/**
 * Backward-compatible flat exports.
 * Early callers imported helpers directly from the repository root; these
 * re-exports keep that surface intact while implementation lives in the
 * canonical core, validation, errors, config and utils modules.
 */

export {
  PsqnError, ConfigError, ValidationError, DocumentParseError, CorpusError,
  FileSystemError, ERROR_CODES, EXIT_CODES, isErrorCode, isPsqnError,
  getErrorCode, formatError, toErrorRecord,
} from '../errors/index.js';
export {
  normalizeText, collapseWhitespace, countCharacters, tokenize, truncateText,
} from '../utils/text.js';
export { parseDocument, parseMany } from './parser.js';
export {
  isValidHttpUrl, validateDocument, validateSearchOptions, validateCorpusOptions,
} from '../validation/document.js';
export {
  IssueCollector, SEVERITY, formatIssues,
} from '../validation/issues.js';
export { createDocument, documentStats, corpusStats } from './model.js';
export { loadCorpus, loadCorpusFromMemory } from './corpus.js';
export { buildIndex, searchIndex, findDuplicates } from './index.js';
export { buildReport, formatReport } from './report.js';
export {
  DEFAULT_CONFIG, DEFAULT_LIMITS, DEFAULT_CATEGORIES, SECTION_MARKERS,
  CORPUS_EXTENSION, createConfig, loadConfig,
} from '../config/defaults.js';
export {
  assertNonEmptyString, assertPlainObject, assertPositiveInteger,
  assertNonNegativeInteger, assertArray, clampInteger,
} from '../utils/assert.js';
export { readTextFile, listFiles, writeTextFile } from '../utils/fs.js';
