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

function readPairs(lines, sourcePrefix, file) {
  const entries = [];
  let pendingHeadline = null;
  let pendingLine = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line) continue;

    if (line.startsWith(sourcePrefix)) {
      if (pendingHeadline === null) {
        throw new DocumentParseError('Source line without preceding headline', file, { line: i + 1 });
      }
      const url = stripPrefix(line, sourcePrefix);
      if (!url) {
        throw new DocumentParseError('Empty source URL', file, { line: i + 1, headline: pendingHeadline });
      }
      entries.push({ headline: pendingHeadline, url, line: pendingLine });
      pendingHeadline = null;
      pendingLine = 0;
    } else if (CATEGORY_HEADING_PATTERN.test(line)) {
      if (pendingHeadline !== null) {
        throw new DocumentParseError('Headline without source URL before next section', file, {
          line: pendingLine,
          headline: pendingHeadline,
        });
      }
      continue;
    } else if (pendingHeadline === null) {
      pendingHeadline = line;
      pendingLine = i + 1;
    } else {
      throw new DocumentParseError('Consecutive headline lines without a source URL', file, {
        line: pendingLine,
        nextLine: i + 1,
      });
    }
  }

  if (pendingHeadline !== null) {
    throw new DocumentParseError('Trailing headline without source URL', file, {
      line: pendingLine,
      headline: pendingHeadline,
    });
  }
  return entries;
}
