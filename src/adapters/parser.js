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

export function parseDocument(raw, { file = UNKNOWN_FILE, config = createConfig() } = {}) {
  assertNonEmptyString(raw, 'raw');
  const { markers } = config;
  let text;
  try {
    text = normalizeText(raw);
  } catch (cause) {
    throw new DocumentParseError('Unable to normalize document text', file, { cause: String(cause) });
  }
  const lines = splitLines(text);
  if (lines.length < 2) {
    throw new DocumentParseError('Document is too short', file);
  }

  const title = lines[0].trim();
  if (!title) {
    throw new DocumentParseError('Missing document title', file, { line: 1 });
  }

  const updatedAtLine = findLineWithPrefix(lines, markers.updatedAt);
  const columnLine = findLineWithPrefix(lines, markers.column);
  const summaryLine = findLineWithPrefix(lines, markers.summary);
  const bodyLine = findLineWithPrefix(lines, markers.body);
  const digestLine = findLineWithPrefix(lines, markers.digest);

  if (updatedAtLine < 0 || columnLine < 0 || summaryLine < 0 || bodyLine < 0 || digestLine < 0) {
    throw new DocumentParseError('Missing required document section', file, {
      updatedAt: updatedAtLine >= 0,
      column: columnLine >= 0,
      summary: summaryLine >= 0,
      body: bodyLine >= 0,
      digest: digestLine >= 0,
    });
  }

  const sectionOrder = [updatedAtLine, columnLine, summaryLine, bodyLine, digestLine];
  for (let i = 1; i < sectionOrder.length; i += 1) {
    if (sectionOrder[i] <= sectionOrder[i - 1]) {
      throw new DocumentParseError('Document sections are out of order', file, { sectionOrder });
    }
  }

  const updatedAt = stripPrefix(lines[updatedAtLine], markers.updatedAt);
  const column = stripPrefix(lines[columnLine], markers.column);
  const themeIndex = column.indexOf(THEME_PREFIX);
  const columnName = themeIndex >= 0 ? column.slice(0, themeIndex).trim() : column;
  const theme = themeIndex >= 0 ? column.slice(themeIndex + THEME_PREFIX.length).trim() : '';

  const summary = collectParagraphs(lines, summaryLine + 1, bodyLine);
  const body = collectParagraphs(lines, bodyLine + 1, digestLine);
  if (!summary || !body) {
    throw new DocumentParseError('Summary or body section is empty', file);
  }

  const digestLines = lines.slice(digestLine + 1);
  let category = DEFAULT_CATEGORY;
  const firstCategory = digestLines.find((line) => CATEGORY_HEADING_PATTERN.test(line.trim()));
  if (firstCategory) category = firstCategory.trim();

  const entries = readPairs(digestLines, markers.sourcePrefix, file);
  if (entries.length === 0) {
    throw new DocumentParseError('Digest contains no source entries', file);
  }

  return {
    file,
    title,
    updatedAt,
    column: columnName,
    theme,
    summary,
    body,
    category,
    entries,
  };
}

export function parseMany(documents, options = {}) {
  if (!Array.isArray(documents)) {
    throw new TypeError('documents must be an array of { file, raw } objects');
  }
  return documents.map((item) => {
    if (!item || typeof item !== 'object' || typeof item.raw !== 'string') {
      throw new DocumentParseError('Invalid document input', String(item?.file ?? UNKNOWN_FILE));
    }
    return parseDocument(item.raw, { ...options, file: item.file ?? UNKNOWN_FILE });
  });
}
