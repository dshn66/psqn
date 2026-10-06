import { createConfig } from '../config/defaults.js';
import { CorpusError, DocumentParseError, formatError } from './errors.js';
import { parseDocument } from './parser.js';
import { validateCorpusOptions } from './validator.js';
import { listFiles, readTextFile } from '../utils/fs.js';
import { assertNonEmptyString } from '../utils/assert.js';

/**
 * Load and parse a corpus of markdown documents from disk or memory.
 */

