/**
 * Backward-compatible error facade over src/errors/index.js.
 * Legacy callers import PsqnError / ValidationError / DocumentParseError /
 * CorpusError / formatError from src/core/errors.js; the canonical definitions
 * now live in src/errors/ with stable machine-readable codes.
 */

export class PsqnError extends Error {
  constructor(message, details = undefined) {
    super(message);
    this.name = new.target.name;
    this.details = details;
  }
}

export class ValidationError extends PsqnError {}

export class DocumentParseError extends PsqnError {
  constructor(message, file = undefined, details = undefined) {
    super(message, details);
    this.file = file;
  }
}

export class CorpusError extends PsqnError {}

export function formatError(error) {
  if (error instanceof PsqnError) {
    const context = error.file ? ` (${error.file})` : '';
    const detail = error.details ? `: ${JSON.stringify(error.details)}` : '';
    return `${error.name}${context}: ${error.message}${detail}`;
  }
  return error instanceof Error ? `${error.name}: ${error.message}` : String(error);
}
