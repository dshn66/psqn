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
