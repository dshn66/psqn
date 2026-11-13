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
export function decodePercentEncoding(value) {
  if (typeof value !== 'string') {
    return {
      ok: false,
      error: new AuditError(AUDIT_CODES.INVALID_ENCODING, 'Expected a string to decode', {
        receivedType: typeof value,
      }),
    };
  }
  const bad = PERCENT_RE.exec(value);
  if (bad) {
    return {
      ok: false,
      error: new AuditError(
        AUDIT_CODES.INVALID_PERCENT_ENCODING,
        `Malformed percent escape at offset ${bad.index}`,
        { offset: bad.index, fragment: value.slice(Math.max(0, bad.index - 8), bad.index + 8) },
      ),
    };
  }
  try {
    return { ok: true, value: decodeURIComponent(value) };
  } catch (cause) {
    return {
      ok: false,
      error: new AuditError(AUDIT_CODES.INVALID_ENCODING, cause instanceof Error ? cause.message : String(cause), {
        decodeMethod: 'decodeURIComponent',
      }),
    };
  }
}

/**
 * Extract source URL records from document lines with exact line numbers.
 */
export function extractSources(text) {
  if (typeof text !== 'string' || text.length === 0) return [];
  const sources = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line.startsWith('｜来源：')) continue;
    const url = line.slice('｜来源：'.length).trim();
    const lineNo = i + 1;
    if (url.length === 0) {
      sources.push({
        line: lineNo,
        url: '',
        ok: false,
        code: AUDIT_CODES.MALFORMED_SOURCE,
      });
      continue;
    }
    const decoded = decodePercentEncoding(url);
    sources.push(decoded.ok
      ? { line: lineNo, url, decoded: decoded.value, ok: true }
      : { line: lineNo, url, ok: false, code: decoded.error.code, detail: decoded.error.message });
  }
  return sources;
}

/**
 * Extract numbered section headings (一、二、...) with line numbers.
 */
export function extractSections(text) {
  if (typeof text !== 'string' || text.length === 0) return [];
  const sections = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const match = HEADING_RE.exec(lines[i].trim());
    if (match) sections.push({ line: i + 1, title: match[1] });
  }
  return sections;
}

/**
 * Audit a single document in memory. Pure, deterministic and idempotent.
 */
export function auditDocument(text, filename = '<memory>') {
  const diagnostics = [];
  if (typeof text !== 'string') {
    diagnostics.push({
      code: AUDIT_CODES.INVALID_ENCODING,
      file: filename,
      line: 0,
      message: 'Document content must be a string',
    });
    return { file: filename, sources: [], sections: [], diagnostics, ok: false };
  }
  if (text.includes('\uFFFD')) {
    diagnostics.push({
      code: AUDIT_CODES.INVALID_ENCODING,
      file: filename,
      line: 0,
      message: 'Document contains Unicode replacement character (invalid UTF-8 decode)',
    });
  }

  const sources = extractSources(text);
  const sections = extractSections(text);
  const seenUrls = new Map();
  const seenSections = new Map();

  for (const source of sources) {
    if (!source.ok) {
      diagnostics.push({
        code: source.code,
        file: filename,
        line: source.line,
        message: source.detail ?? 'Malformed source line',
        detail: source.url,
      });
      continue;
    }
    const key = source.decoded;
    if (seenUrls.has(key)) {
      diagnostics.push({
        code: AUDIT_CODES.DUPLICATE_ENTRY,
        file: filename,
        line: source.line,
        message: `Duplicate source URL (first seen on line ${seenUrls.get(key)})`,
        detail: source.url,
      });
    } else {
      seenUrls.set(key, source.line);
    }
  }

  for (const section of sections) {
    if (seenSections.has(section.title)) {
      diagnostics.push({
        code: AUDIT_CODES.DUPLICATE_SECTION,
        file: filename,
        line: section.line,
        message: `Duplicate section heading (first seen on line ${seenSections.get(section.title)})`,
        detail: section.title,
      });
    } else {
      seenSections.set(section.title, section.line);
    }
  }

  return {
    file: filename,
    sources,
    sections,
    diagnostics,
    ok: diagnostics.length === 0,
  };
}

function assertBudget(startedAt, options) {
  if (Date.now() - startedAt > options.timeoutMs) {
    throw new AuditError(AUDIT_CODES.TIMEOUT, `Audit exceeded ${options.timeoutMs}ms budget`, {
      timeoutMs: options.timeoutMs,
    });
  }
}

async function readDocument(filePath, options) {
  const info = await stat(filePath);
  if (!info.isFile()) {
    throw new AuditError(AUDIT_CODES.INVALID_PATH, 'Not a regular file', { path: filePath });
  }
  if (info.size > options.maxBytes) {
    throw new AuditError(AUDIT_CODES.FILE_TOO_LARGE, `File exceeds ${options.maxBytes} bytes`, {
      path: filePath,
      size: info.size,
      maxBytes: options.maxBytes,
    });
  }
  return readFile(filePath, 'utf8');
}

/**
 * Audit a list of files. Duplicate paths are collapsed (idempotent re-entry),
 * failures are isolated per file and reported in `errors`, never aborting siblings.
 */
export async function auditFiles(paths, options = {}) {
  const opts = {
    maxBytes: options.maxBytes ?? DEFAULT_MAX_BYTES,
    timeoutMs: options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    root: options.root ? resolve(options.root) : process.cwd(),
    log: options.log ?? null,
  };
  const startedAt = Date.now();
  const emit = (level, message, context) => {
    if (typeof opts.log === 'function') opts.log({ level, message, ...context });
  };

  const normalized = [];
  const seenPaths = new Set();
  for (const candidate of Array.isArray(paths) ? paths : []) {
    if (typeof candidate !== 'string' || candidate.trim() === '') {
      emit('warn', 'Skipped invalid path entry', { code: AUDIT_CODES.INVALID_PATH, entry: candidate });
      continue;
    }
    const abs = resolve(opts.root, candidate);
    if (seenPaths.has(abs)) {
      emit('info', 'Collapsed duplicate path entry', { code: AUDIT_CODES.DUPLICATE_ENTRY, path: abs });
      continue;
    }
    seenPaths.add(abs);
    normalized.push({ abs, label: relative(opts.root, abs) || basename(abs) });
  }

  const documents = [];
  const errors = [];

  if (normalized.length === 0) {
    emit('warn', 'No files supplied for audit', { code: AUDIT_CODES.EMPTY_INPUT });
    errors.push({ code: AUDIT_CODES.EMPTY_INPUT, file: null, line: 0, message: 'No files supplied for audit' });
    return { documents, errors, ok: false, totalFiles: 0 };
  }

  // Process sequentially to keep deterministic ordering and bounded memory.
  for (const entry of normalized) {
    try {
      assertBudget(startedAt, opts);
      const text = await readDocument(entry.abs, opts);
      assertBudget(startedAt, opts);
      const result = auditDocument(text, entry.label);
      documents.push(result);
      if (!result.ok) {
        emit('warn', 'Document audit reported diagnostics', {
          file: entry.label,
          count: result.diagnostics.length,
        });
      }
      for (const diagnostic of result.diagnostics) {
        emit('warn', diagnostic.message, { ...diagnostic });
      }
    } catch (cause) {
      const code = cause instanceof AuditError ? cause.code : AUDIT_CODES.UNREADABLE_FILE;
      const message = cause instanceof Error ? cause.message : String(cause);
      const record = {
        code,
        file: entry.label,
        line: 0,
        message,
        ...(cause instanceof AuditError ? cause.context : {}),
      };
      errors.push(record);
      emit('error', message, record);
    }
  }

  const ok = errors.length === 0 && documents.every((doc) => doc.ok);
  return { documents, errors, ok, totalFiles: normalized.length };
}

/**
 * Discover markdown files in a directory, sorted for deterministic output.
 */
export async function discoverMarkdownFiles(dir, options = {}) {
  const root = resolve(dir);
  const maxDepth = options.maxDepth ?? 2;
  const folders = [{ path: root, depth: 0 }];
  const found = [];
  const failures = [];

  while (folders.length > 0) {
    const current = folders.shift();
    let entries;
    try {
      entries = await readdir(current.path, { withFileTypes: true });
    } catch (cause) {
      failures.push({
        code: AUDIT_CODES.UNREADABLE_FILE,
        file: relative(root, current.path) || '.',
        line: 0,
        message: cause instanceof Error ? cause.message : String(cause),
      });
      continue;
    }
    for (const entry of entries) {
      const abs = join(current.path, entry.name);
      if (entry.isDirectory() && current.depth < maxDepth) {
        folders.push({ path: abs, depth: current.depth + 1 });
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
        found.push(abs);
      }
    }
  }
  return { files: found.sort(), failures };
}

async function main() {
  const target = process.argv[2] ?? process.cwd();
  const root = resolve(target);
  const { files, failures } = await discoverMarkdownFiles(root);
  const report = await auditFiles(files, { root });
  report.errors = [...failures, ...report.errors];
  report.ok = report.ok && failures.length === 0;
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  if (!report.ok) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((cause) => {
    const err = cause instanceof AuditError ? cause.toJSON() : { code: 'UNEXPECTED', message: String(cause) };
    process.stderr.write(`${JSON.stringify(err, null, 2)}\n`);
    process.exitCode = 1;
  });
}
