import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve, extname, join } from 'node:path';
import { assertNonEmptyString } from './assert.js';

/**
 * Safe filesystem helpers with explicit error propagation.
 */

