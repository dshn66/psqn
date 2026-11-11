import { createConfig } from '../adapters/config.js';
import { CorpusError, DocumentParseError, formatError } from '../adapters/errors.js';
import { ERROR_CODES } from '../adapters/error-codes.js';
import { parseDocument } from '../adapters/parser.js';
import { validateCorpusOptions } from '../adapters/document.js';
import { listFiles, readTextFile } from '../adapters/fs.js';
import { assertNonEmptyString } from '../adapters/assert.js';
import { UNKNOWN_FILE } from '../adapters/constants.js';

/**
 * Corpus loading service.
 *
 * Contract: accepts a directory (or explicit `files` list) in-memory items,
 * resolves effective configuration, enforces maxDocuments/maxBytes limits and
 * returns `{ documents, errors, root }`. In strict mode the first failure is
 * thrown; otherwise errors are collected as `{ file, message }` records.
 */

function enforceDocumentLimit(count, maxDocuments) {
  if (count > maxDocuments) {
    throw new CorpusError(`Corpus exceeds maxDocuments (${count} > ${maxDocuments})`, {
      code: ERROR_CODES.CORPUS_LIMIT_EXCEEDED,
      limit: maxDocuments,
      actual: count,
    });
  }
}

export function loadCorpus(source, options = {}) {
  assertNonEmptyString(source, 'source');
  const config = createConfig(options.config);
  validateCorpusOptions({ ...options, config });
  const maxDocuments = options.maxDocuments ?? config.limits.maxCorpusDocuments;
  const maxBytes = options.maxBytes ?? config.limits.maxDocumentBytes;
  const configForParser = { ...options, config };

  const files = options.files
    ? options.files.map((file) => assertNonEmptyString(file, 'file'))
    : listFiles(source, { extension: config.extension, recursive: options.recursive ?? false });
  if (files.length === 0) {
    throw new CorpusError(`No ${config.extension} documents found in ${source}`, {
      code: ERROR_CODES.EMPTY_CORPUS,
      root: source,
    });
  }
  enforceDocumentLimit(files.length, maxDocuments);

  const documents = [];
  const errors = [];
  for (const file of files) {
    try {
      const raw = readTextFile(file, { maxBytes });
      documents.push(parseDocument(raw, { ...configForParser, file }));
    } catch (error) {
      if (options.strict === true) {
        if (error instanceof DocumentParseError) throw error;
        throw new CorpusError(`Failed to load ${file}: ${formatError(error)}`, { file });
      }
      errors.push({ file, message: formatError(error) });
    }
  }
  return { documents, errors, root: source };
}

export function loadCorpusFromMemory(entries, options = {}) {
  if (!Array.isArray(entries)) {
    throw new CorpusError('entries must be an array of { file, raw } objects', {
      code: ERROR_CODES.INVALID_ARGUMENT,
    });
  }
  const config = createConfig(options.config);
  validateCorpusOptions({ ...entries, config });
  const maxDocuments = options.maxDocuments ?? config.limits.maxCorpusDocuments;
  enforceDocumentLimit(entries.length, maxDocuments);

  const documents = [];
  const errors = [];
  for (const item of entries) {
    const file = item?.file ?? UNKNOWN_FILE;
    try {
      documents.push(parseDocument(item.raw, { ...options, config, file }));
    } catch (error) {
      if (options.strict === true) throw error;
      errors.push({ file, message: formatError(error) });
    }
  }
  return { documents, errors, root: UNKNOWN_FILE };
}
