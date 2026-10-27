import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve, extname, join } from 'node:path';
import { FileSystemError } from '../errors/index.js';
import { ERROR_CODES } from '../errors/codes.js';
import { CORPUS_EXTENSION, DEFAULT_LIMITS } from '../config/constants.js';
import { assertNonEmptyString } from './assert.js';

/**
 * Safe filesystem helpers with explicit, coded error propagation.
 */

export function readTextFile(filePath, { maxBytes } = {}) {
  assertNonEmptyString(filePath, 'filePath');
  const abs = resolve(filePath);
  const info = statSync(abs);
  if (!info.isFile()) {
    throw new Error(`Not a regular file: ${abs}`);
  }
  if (Number.isFinite(maxBytes) && info.size > maxBytes) {
    throw new RangeError(`File exceeds maxBytes (${info.size} > ${maxBytes}): ${abs}`);
  }
  return readFileSync(abs, 'utf8');
}

export function listFiles(dirPath, { extension = '.md', recursive = false } = {}) {
  assertNonEmptyString(dirPath, 'dirPath');
  const abs = resolve(dirPath);
  const info = statSync(abs);
  if (!info.isDirectory()) {
    throw new Error(`Not a directory: ${abs}`);
  }
  const result = [];
  const visit = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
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
    throw new TypeError('content must be a string');
  }
  const abs = resolve(filePath);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, content, 'utf8');
  return abs;
}
