import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve, extname, join } from 'node:path';
import { FileSystemError } from './errors.js';
import { ERROR_CODES } from './error-codes.js';
import { CORPUS_EXTENSION, DEFAULT_LIMITS } from './constants.js';
import { assertNonEmptyString } from './assert.js';

/**
 * Safe filesystem helpers with explicit, coded error propagation.
 * Adapter contract: never leak raw Node fs error objects; wrap every failure
 * in a FileSystemError with a stable code, absolute path and original cause.
 */

function wrapFsError(cause, file, code = ERROR_CODES.FILE_IO_ERROR) {
  if (cause instanceof FileSystemError) return cause;
  const sysCode = cause?.code;
  let mapped = code;
  if (sysCode === 'ENOENT' || sysCode === 'ENOTDIR') {
    mapped = ERROR_CODES.FILE_NOT_FOUND;
  } else if (sysCode === 'EACCES' || sysCode === 'EPERM') {
    mapped = ERROR_CODES.DIR_NOT_ACCESSIBLE;
  }
  return new FileSystemError(cause?.message ?? String(cause), { code: mapped, file, cause });
}

export function readTextFile(filePath, { maxBytes = DEFAULT_LIMITS.maxDocumentBytes } = {}) {
  assertNonEmptyString(filePath, 'filePath');
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    throw new FileSystemError('maxBytes must be a positive safe integer', { code: ERROR_CODES.INVALID_ARGUMENT, file: filePath });
  }
  const abs = resolve(filePath);
  let info;
  try {
    info = statSync(abs);
  } catch (cause) {
    throw wrapFsError(cause, abs, ERROR_CODES.FILE_NOT_FOUND);
  }
  if (!info.isFile()) {
    throw new FileSystemError(`Not a regular file: ${abs}`, { code: ERROR_CODES.FILE_NOT_REGULAR, file: abs });
  }
  if (info.size > maxBytes) {
    throw new FileSystemError(`File exceeds maxBytes (${info.size} > ${maxBytes}): ${abs}`, {
      code: ERROR_CODES.FILE_TOO_LARGE,
      file: abs,
      details: { size: info.size, maxBytes },
    });
  }
  try {
    return readFileSync(abs, 'utf8');
  } catch (cause) {
    throw wrapFsError(cause, abs);
  }
}

export function listFiles(dirPath, { extension = CORPUS_EXTENSION, recursive = false } = {}) {
  assertNonEmptyString(dirPath, 'dirPath');
  const abs = resolve(dirPath);
  let info;
  try {
    info = statSync(abs);
  } catch (cause) {
    throw wrapFsError(cause, abs, ERROR_CODES.DIR_NOT_FOUND);
  }
  if (!info.isDirectory()) {
    throw new FileSystemError(`Not a directory: ${abs}`, { code: ERROR_CODES.DIR_NOT_ACCESSIBLE, file: abs });
  }
  const result = [];
  const visit = (current) => {
    let entries;
    try {
      entries = readdirSync(current, { withFileTypes: true });
    } catch (cause) {
      throw wrapFsError(cause, current, ERROR_CODES.DIR_NOT_ACCESSIBLE);
    }
    for (const entry of entries) {
      const full = join(current, entry.name);
      if (entry.isDirectory() && recursive) {
        visit(full);
      } else if (entry.isFile() && (extension === '' || extname(entry.name) === extension)) {
        result.push(full);
      }
    }
  };
  visit(abs);
  return result.sort((a, b) => a.localeCompare(b, 'en'));
}

export function writeTextFile(filePath, content) {
  assertNonEmptyString(filePath, 'filePath');
  if (typeof content !== 'string') {
    throw new FileSystemError('content must be a string', { code: ERROR_CODES.INVALID_ARGUMENT, file: filePath });
  }
  const abs = resolve(filePath);
  try {
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, content, 'utf8');
  } catch (cause) {
    throw wrapFsError(cause, abs);
  }
  return abs;
}
