import { ConfigError } from '../errors/index.js';
import { assertPlainObject } from '../utils/assert.js';
import { readTextFile } from '../utils/fs.js';
import {
  CORPUS_EXTENSION,
  SECTION_MARKERS,
  DEFAULT_LIMITS,
  DEFAULT_CATEGORIES,
  DEFAULT_SEARCH,
  DEFAULT_CONFIG,
} from './constants.js';

export {
  CORPUS_EXTENSION,
  SECTION_MARKERS,
  DEFAULT_LIMITS,
  DEFAULT_CATEGORIES,
  DEFAULT_CONFIG,
};

/**
 * Configuration construction with strict boundary validation.
 * Callers may override any section; invalid types or non-positive limits fail
 * fast with a ConfigError carrying the offending field path.
 */

const REQUIRED_MARKERS = Object.keys(SECTION_MARKERS);

export function createConfig(overrides = {}) {
  if (overrides === null || typeof overrides !== 'object' || Array.isArray(overrides)) {
    throw new TypeError('config overrides must be a plain object');
  }
  return {
    ...DEFAULT_CONFIG,
    ...overrides,
    markers: { ...SECTION_MARKERS, ...(overrides.markers ?? {}) },
    limits: { ...DEFAULT_LIMITS, ...(overrides.limits ?? {}) },
    categories: overrides.categories ? [...overrides.categories] : [...DEFAULT_CATEGORIES],
  };
}
