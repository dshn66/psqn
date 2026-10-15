import { createConfig } from '../config/defaults.js';
import { DocumentParseError } from './errors.js';
import { normalizeText } from './text.js';
import { assertNonEmptyString } from '../utils/assert.js';

/**
 * Parse one AI Builders Digest markdown document into a structured record.
 * Expected layout: title, 更新时间, 栏目, 摘要 section, 正文 section,
 * digest marker, optional category headings, and 「headline + ｜来源：url」 pairs.
 */

const CATEGORY_HEADING = /^\s*([一二三四五六七八九十百]+、[^\n]{1,60})\s*$/;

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
      const url = line.slice(sourcePrefix.length).trim();
      if (!url) {
        throw new DocumentParseError('Empty source URL', file, { line: i + 1, headline: pendingHeadline });
      }
      entries.push({ headline: pendingHeadline, url, line: pendingLine });
      pendingHeadline = null;
      pendingLine = 0;
    } else if (CATEGORY_HEADING.test(line)) {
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

