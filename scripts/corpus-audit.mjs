#!/usr/bin/env node
/**
 * Corpus audit & integrity checker for the AI Builders Digest markdown collection.
 *
 * Hardened for the milestone's edge cases:
 *  - empty inputs / empty file collections
 *  - duplicate keys (repeated source URLs, repeated section headings, repeated input paths)
 *  - invalid percent-encoding in source URLs
 *  - partial failures (one unreadable/invalid file never aborts the whole run)
 *  - timeouts / oversized files (bounded work with explicit budget)
 *  - idempotent re-entry (deterministic output, safe repeated execution)
 *
 * Every diagnostic carries structured context (code, file, line, detail) so callers
 * can pinpoint the origin of a failure.
 */

import { readdir, readFile, stat } from 'node:fs/promises';
import { join, resolve, relative, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

export const AUDIT_CODES = Object.freeze({
  EMPTY_INPUT: 'EMPTY_INPUT',
  INVALID_PATH: 'INVALID_PATH',
  UNREADABLE_FILE: 'UNREADABLE_FILE',
  INVALID_ENCODING: 'INVALID_ENCODING',
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  TIMEOUT: 'TIMEOUT',
  DUPLICATE_ENTRY: 'DUPLICATE_ENTRY',
  DUPLICATE_SECTION: 'DUPLICATE_SECTION',
  INVALID_PERCENT_ENCODING: 'INVALID_PERCENT_ENCODING',
  MALFORMED_SOURCE: 'MALFORMED_SOURCE',
});

const DEFAULT_MAX_BYTES = 2 * 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 10_000;
const SOURCE_LINE_RE = /^｜来源：(.+)$/;
const HEADING_RE = /^([一二三四五六七八九十]+、.+)$/;
const PERCENT_RE = /%(?![0-9a-fA-F]{2})/g;

/**
 * Structured error carrying the origin of a failure.
 */
export class AuditError extends Error {
  constructor(code, message, context = {}) {
    super(message);
    this.name = 'AuditError';
    this.code = code;
    this.context = { ...context };
  }

  toJSON() {
    return {
      code: this.code,
      message: this.message,
      ...this.context,
    };
  }
}

/**
 * Strictly decode percent-encoded URL components.
 * Returns { ok: true, value } or { ok: false, error } instead of throwing,
 * so callers can collect diagnostics without losing partial results.
 */
