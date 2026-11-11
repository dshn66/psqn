import { validateDocument } from '../adapters/document.js';
import { DEFAULT_CATEGORY, UNKNOWN_FILE } from '../adapters/constants.js';
import { assertArray } from '../adapters/assert.js';
import { summarizeDocument, tally, sortByCount, topEntries } from '../utils/aggregate.js';
import { DEFAULT_TOP_DOMAINS } from '../adapters/constants.js';

/**
 * Document and corpus statistics service.
 *
 * Contract: `documentStats` validates a single document (sources optional),
 * `corpusStats` aggregates per-document metrics into deterministic frequency
 * maps. All counting/tallying delegates to src/utils/aggregate.js.
 */

export function createDocument(fields) {
  return validateDocument({ category: DEFAULT_CATEGORY, theme: '', file: UNKNOWN_FILE, ...fields });
}

export function documentStats(doc) {
  validateDocument(doc, { requireSources: false });
  return summarizeDocument(doc);
}

export function corpusStats(documents) {
  assertArray(documents, 'documents');
  const perDocument = documents.map(documentStats);
  const categoryCounts = tally(perDocument, (doc) => doc.category);
  const dateCounts = tally(perDocument, (doc) => doc.updatedAt);
  const domainCounts = new Map();
  let entries = 0;

  for (const doc of perDocument) {
    entries += doc.entryCount;
    for (const domain of doc.domains) {
      domainCounts.set(domain, (domainCounts.get(domain) ?? 0) + 1);
    }
  }

  return {
    documentCount: perDocument.length,
    entryCount: entries,
    uniqueCategories: categoryCounts.size,
    uniqueDomains: domainCounts.size,
    categories: Object.fromEntries(sortByCount(categoryCounts)),
    updatedAt: Object.fromEntries([...dateCounts].sort((a, b) => String(a[0]).localeCompare(String(b[0]), 'en'))),
    topDomains: topEntries(domainCounts, DEFAULT_TOP_DOMAINS)
      .map(({ key, count }) => ({ domain: key, count })),
    documents: perDocument,
  };
}
