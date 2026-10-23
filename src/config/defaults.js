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

function validateExtension(extension) {
  if (typeof extension !== 'string') {
    throw new ConfigError('config.extension must be a string', { field: 'extension' });
  }
  if (extension !== '' && !extension.startsWith('.')) {
    throw new ConfigError('config.extension must start with "." or be empty', { field: 'extension' });
  }
}

function validateMarkers(markers) {
  assertPlainObject(markers, 'config.markers');
  for (const key of REQUIRED_MARKERS) {
    if (typeof markers[key] !== 'string' || markers[key].length === 0) {
      throw new ConfigError('config.markers entries must be non-empty strings', { field: `markers.${key}` });
    }
  }
}

function validateLimits(limits) {
  assertPlainObject(limits, 'config.limits');
  for (const [key, value] of Object.entries(limits)) {
    if (!Number.isSafeInteger(value) || value < 1) {
      throw new ConfigError('config.limits entries must be positive safe integers', { field: `limits.${key}` });
    }
  }
}

function validateCategories(categories) {
  if (!Array.isArray(categories) || categories.some((c) => typeof c !== 'string' || !c.trim())) {
    throw new ConfigError('config.categories must be an array of non-empty strings', { field: 'categories' });
  }
}

function validateSearch(search) {
  assertPlainObject(search, 'config.search');
  if (!Number.isSafeInteger(search.limit) || search.limit < 1) {
    throw new ConfigError('config.search.limit must be a positive safe integer', { field: 'search.limit' });
  }
  if (!Number.isSafeInteger(search.offset) || search.offset < 0) {
    throw new ConfigError('config.search.offset must be a non-negative safe integer', { field: 'search.offset' });
  }
  if (!Number.isSafeInteger(search.excerptLength) || search.excerptLength < 1) {
    throw new ConfigError('config.search.excerptLength must be a positive safe integer', { field: 'search.excerptLength' });
  }
}

export function createConfig(overrides = {}) {
  assertPlainObject(overrides, 'config overrides');
  const config = {
    ...DEFAULT_CONFIG,
    ...overrides,
    markers: { ...SECTION_MARKERS, ...(overrides.markers ?? {}) },
    limits: { ...DEFAULT_LIMITS, ...(overrides.limits ?? {}) },
    categories: overrides.categories ? [...overrides.categories] : [...DEFAULT_CATEGORIES],
    search: { ...DEFAULT_SEARCH, ...(overrides.search ?? {}) },
  };
  validateExtension(config.extension);
  validateMarkers(config.markers);
  validateLimits(config.limits);
  validateCategories(config.categories);
  validateSearch(config.search);
  return config;
}

/**
 * Load configuration from an explicit options.config object or a JSON file
 * path, merging over defaults. Used by the CLI and programmatic callers.
 */
export function loadConfig(options = {}) {
  assertPlainObject(options, 'options');
  const { configPath, env = process.env } = options;
  const path = configPath ?? env?.PSQN_CONFIG;
  let fileOverrides = {};
  if (path) {
    const raw = readTextFile(path, { maxBytes: DEFAULT_LIMITS.maxDocumentBytes });
    try {
      fileOverrides = JSON.parse(raw);
    } catch (cause) {
      throw new ConfigError(`Invalid JSON in config file ${path}`, { field: 'configPath', path, cause: String(cause) });
    }
    assertPlainObject(fileOverrides, 'config file');
  }
  return createConfig({ ...fileOverrides, ...(options.config ?? {}) });
}
