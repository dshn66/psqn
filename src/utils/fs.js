import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve, extname, join } from 'node:path';
import { assertNonEmptyString } from './assert.js';

/**
 * Safe filesystem helpers with explicit error propagation.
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

