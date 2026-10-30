/**
 * Backward-compatible error facade over src/errors/index.js.
 * Legacy callers import PsqnError / ValidationError / DocumentParseError /
 * CorpusError / formatError from src/core/errors.js; the canonical definitions
 * now live in src/errors/ with stable machine-readable codes.
 */

export {
  PsqnError,
  ConfigError,
  ValidationError,
  DocumentParseError,
  CorpusError,
  FileSystemError,
  ERROR_CODES,
  EXIT_CODES,
  isErrorCode,
  isPsqnError,
  getErrorCode,
  formatError,
  toErrorRecord,
} from '../errors/index.js';
