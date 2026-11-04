/**
 * Stable machine-readable error codes and CLI exit codes.
 * All thrown psqn errors carry a code from ERROR_CODES so callers never need
 * to inspect message strings to classify failures.
 */

export const ERROR_CODES = Object.freeze({
  INVALID_CONFIG: 'E_INVALID_CONFIG',
  INVALID_ARGUMENT: 'E_INVALID_ARGUMENT',
  VALIDATION_FAILED: 'E_VALIDATION_FAILED',
  INVALID_SEARCH_OPTIONS: 'E_INVALID_SEARCH_OPTIONS',
  INVALID_CORPUS_OPTIONS: 'E_INVALID_CORPUS_OPTIONS',
  DOCUMENT_PARSE_ERROR: 'E_DOCUMENT_PARSE',
  EMPTY_CORPUS: 'E_EMPTY_CORPUS',
  CORPUS_LIMIT_EXCEEDED: 'E_CORPUS_LIMIT',
  FILE_NOT_FOUND: 'E_FILE_NOT_FOUND',
  FILE_NOT_REGULAR: 'E_FILE_NOT_REGULAR',
  DIR_NOT_FOUND: 'E_DIR_NOT_FOUND',
  DIR_NOT_ACCESSIBLE: 'E_DIR_NOT_ACCESSIBLE',
  FILE_TOO_LARGE: 'E_FILE_TOO_LARGE',
  FILE_IO_ERROR: 'E_FILE_IO',
  INVALID_INDEX: 'E_INVALID_INDEX',
  INVALID_REPORT: 'E_INVALID_REPORT',
  UNKNOWN: 'E_UNKNOWN',
});

export const EXIT_CODES = Object.freeze({
  OK: 0,
  ERROR: 1,
  USAGE_ERROR: 2,
});

export function isErrorCode(value) {
  return typeof value === 'string' && Object.values(ERROR_CODES).includes(value);
}
