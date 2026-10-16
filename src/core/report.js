import { corpusStats } from './model.js';
import { findDuplicates } from './index.js';
import { assertArray, assertNonEmptyString } from '../utils/assert.js';

/**
 * Human-readable report generation.
 */

export function buildReport(documents, { loadErrors = [], index = null, title = 'PSQN 语料库基线报告' } = {}) {
  assertArray(documents, 'documents');
  assertArray(loadErrors, 'loadErrors');
  assertNonEmptyString(title, 'title');
  const stats = corpusStats(documents);
  const duplicates = index ? findDuplicates(index) : [];
  return {
    title,
    generatedAt: new Date().toISOString(),
    ...stats,
    loadErrorCount: loadErrors.length,
    loadErrors,
    duplicateUrlCount: duplicates.length,
    duplicateUrls: duplicates,
  };
}
