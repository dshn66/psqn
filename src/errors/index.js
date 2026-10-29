import { ERROR_CODES, EXIT_CODES, isErrorCode } from './codes.js';

export { ERROR_CODES, EXIT_CODES, isErrorCode };

/**
 * Typed errors with stable codes for the psqn toolkit.
 */

export class PsqnError extends Error {
  constructor(message, { code = ERROR_CODES.UNKNOWN, details = undefined, cause = undefined } = {}) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = new.target.name;
    this.code = isErrorCode(code) ? code : ERROR_CODES.UNKNOWN;
    this.details = details;
    if (cause !== undefined) this.cause = cause;
  }
}

export class ConfigError extends PsqnError {
  constructor(message, details = undefined) {
    super(message, { code: ERROR_CODES.INVALID_CONFIG, details });
  }
}

export class ValidationError extends PsqnError {
  constructor(message, details = undefined, code = ERROR_CODES.VALIDATION_FAILED) {
    super(message, { code, details });
  }
}

export class DocumentParseError extends PsqnError {
  constructor(message, file = undefined, details = undefined, code = ERROR_CODES.DOCUMENT_PARSE_ERROR) {
    super(message, { code, details });
    this.file = file;
  }
}

export class CorpusError extends PsqnError {
  constructor(message, details = undefined, code = ERROR_CODES.UNKNOWN) {
    super(message, { code, details });
  }
}

export class FileSystemError extends PsqnError {
  constructor(message, { code = ERROR_CODES.FILE_IO_ERROR, file = undefined, details = undefined, cause = undefined } = {}) {
    super(message, { code, details, cause });
    this.file = file;
  }
}

export function isPsqnError(error) {
  return error instanceof PsqnError;
}

export function getErrorCode(error) {
  if (error instanceof PsqnError) return error.code;
  if (error instanceof RangeError) return ERROR_CODES.INVALID_ARGUMENT;
  if (error instanceof TypeError) return ERROR_CODES.INVALID_ARGUMENT;
  return ERROR_CODES.UNKNOWN;
}
