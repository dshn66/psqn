import { createConfig } from './config.js';
import { DocumentParseError } from './errors.js';
import { normalizeText } from './text.js';
import { splitLines, findLineWithPrefix, collectParagraphs, stripPrefix } from './lines.js';
import { CATEGORY_HEADING_PATTERN, THEME_PREFIX, DEFAULT_CATEGORY, UNKNOWN_FILE } from './constants.js';
import { assertNonEmptyString } from './assert.js';

/**
 * Parse one AI Builders Digest markdown document into a structured record.
 * Adapter contract: pure transformation from raw text to a document record;
 * never touches the filesystem. Every malformed layout raises a coded
 * DocumentParseError with the offending line number.
 */

