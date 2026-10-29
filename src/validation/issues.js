import { ERROR_CODES } from '../errors/codes.js';

export const SEVERITY = Object.freeze({ ERROR: 'error', WARNING: 'warning' });

/**
 * Collect structured validation issues with stable codes and severity.
 * Used by document, options and config validators before throwing so callers
 * can inspect every failure at once instead of fixing one field at a time.
 */
export class IssueCollector {
  constructor(defaultCode = ERROR_CODES.VALIDATION_FAILED) {
    this.defaultCode = defaultCode;
    this.issues = [];
  }

  add(field, message, { code = this.defaultCode, severity = SEVERITY.ERROR } = {}) {
    this.issues.push({ field, message, code, severity });
    return this;
  }

  error(field, message, code = this.defaultCode) {
    return this.add(field, message, { code, severity: SEVERITY.ERROR });
  }

  warning(field, message, code = this.defaultCode) {
    return this.add(field, message, { code, severity: SEVERITY.WARNING });
  }

  get hasErrors() {
    return this.issues.some((issue) => issue.severity === SEVERITY.ERROR);
  }

  get errors() {
    return this.issues.filter((issue) => issue.severity === SEVERITY.ERROR);
  }

  get warnings() {
    return this.issues.filter((issue) => issue.severity === SEVERITY.WARNING);
  }

  toJSON() {
    return [...this.issues];
  }
}

export function formatIssues(issues) {
  return issues.map((issue) => `${issue.field || '<root>'}: ${issue.message} [${issue.code}]`).join('; ');
}
