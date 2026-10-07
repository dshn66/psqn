import { createConfig } from '../config/defaults.js';
import { CorpusError, DocumentParseError, formatError } from './errors.js';
import { parseDocument } from './parser.js';
import { validateCorpusOptions } from './validator.js';
import { listFiles, readTextFile } from '../utils/fs.js';
import { assertNonEmptyString } from '../utils/assert.js';

/**
 * Load and parse a corpus of markdown documents from disk or memory.
 */

export function loadCorpus(source, options = {}) {
  assertNonEmptyString(source, 'source');
  const config = createConfig(options.config);
  validateCorpusOptions({ ...options, config });
  const maxDocuments = options.maxDocuments ?? config.limits.maxCorpusDocuments;
  const maxBytes = options.maxBytes ?? config.limits.maxDocumentBytes;
  const configForParser = { ...options, config };

  let files;
  if (options.files) {
    files = options.files.map((file) => assertNonEmptyString(file, 'file'));
  } else {
    files = listFiles(source, { extension: config.extension, recursive: options.recursive ?? false });
  }
  if (files.length === 0) {
    throw new CorpusError(`No ${config.extension} documents found in ${source}`);
  }
  if (files.length > maxDocuments) {
    throw new CorpusError(`Corpus exceeds maxDocuments (${files.length} > ${maxDocuments})`);
  }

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
