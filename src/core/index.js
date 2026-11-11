/**
 * Backward-compatible search index facade over src/services/index.js and
 * src/services/search.js.
 */

export { buildIndex, findDuplicates } from '../services/index.js';
export { searchIndex } from '../services/search.js';
