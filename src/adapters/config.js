import { ConfigError } from './errors.js';
import { assertPlainObject } from './assert.js';
import { readTextFile } from './fs.js';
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
