/**
 * Backward-compatible parser facade over src/adapters/parser.js.
 * Implementation lives in the adapter layer; legacy core import paths remain
 * stable for existing callers.
 */

export { parseDocument, parseMany } from '../adapters/parser.js';
