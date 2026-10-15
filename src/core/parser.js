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

export function parseDocument(raw, { file = '<memory>', config = createConfig() } = {}) {
  assertNonEmptyString(raw, 'raw');
  const { markers } = config;
  let text;
  try {
    text = normalizeText(raw);
  } catch (cause) {
    throw new DocumentParseError('Unable to normalize document text', file, { cause: String(cause) });
  }
  const lines = text.split('\n');
  if (lines.length < 2) {
    throw new DocumentParseError('Document is too short', file);
  }

  const title = lines[0].trim();
  if (!title) {
    throw new DocumentParseError('Missing document title', file, { line: 1 });
  }

  const findLine = (prefix) => lines.findIndex((line) => line.trim().startsWith(prefix));
  const updatedAtLine = findLine(markers.updatedAt);
  const columnLine = findLine(markers.column);
  const summaryLine = findLine(markers.summary);
  const bodyLine = findLine(markers.body);
  const digestLine = findLine(markers.digest);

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

  const updatedAt = lines[updatedAtLine].trim().slice(markers.updatedAt.length).trim();
  const column = lines[columnLine].trim().slice(markers.column.length).trim();
  const themePrefix = '主题：';
  const themeIndex = column.indexOf(themePrefix);
  const columnName = themeIndex >= 0 ? column.slice(0, themeIndex).trim() : column;
  const theme = themeIndex >= 0 ? column.slice(themeIndex + themePrefix.length).trim() : '';

  const collectParagraphs = (start, end) => lines
    .slice(start, end)
    .map((line) => line.trim())
    .filter(Boolean);

  const summary = collectParagraphs(summaryLine + 1, bodyLine).join('\n');
  const body = collectParagraphs(bodyLine + 1, digestLine).join('\n');
  if (!summary || !body) {
    throw new DocumentParseError('Summary or body section is empty', file);
  }

  const digestLines = lines.slice(digestLine + 1);
  let category = '未分类';
  const firstCategory = digestLines.find((line) => CATEGORY_HEADING.test(line.trim()));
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
      throw new DocumentParseError('Invalid document input', String(item?.file ?? '<memory>'));
    }
    return parseDocument(item.raw, { ...options, file: item.file ?? '<memory>' });
  });
}
