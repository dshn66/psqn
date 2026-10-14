import { validateDocument } from './validator.js';
import { countCharacters } from './text.js';
import { assertArray } from '../utils/assert.js';

/**
 * Document model helpers and summary statistics.
 */

export function createDocument(fields) {
  return validateDocument({ category: '未分类', theme: '', file: '<memory>', ...fields });
}

export function documentStats(doc) {
  validateDocument(doc, { requireSources: false });
  const entryCount = doc.entries.length;
  const uniqueUrls = new Set(doc.entries.map((entry) => entry.url)).size;
  const domains = new Set();
  for (const entry of doc.entries) {
    try {
      domains.add(new URL(entry.url).hostname);
    } catch {
      // validator rejects invalid URLs before this point; defensive fallback
    }
  }
  return {
    file: doc.file,
    title: doc.title,
    updatedAt: doc.updatedAt,
    category: doc.category,
    entryCount,
    uniqueUrls,
    domainCount: domains.size,
    domains: [...domains].sort(),
    summaryChars: countCharacters(doc.summary),
    bodyChars: countCharacters(doc.body),
    totalChars: countCharacters(doc.summary) + countCharacters(doc.body)
      + doc.entries.reduce((sum, e) => sum + countCharacters(e.headline), 0),
  };
}

export function corpusStats(documents) {
  assertArray(documents, 'documents');
  const perDocument = documents.map(documentStats);
  const categories = new Map();
  const domains = new Map();
  const dates = new Map();
  let entries = 0;

  for (const doc of perDocument) {
    entries += doc.entryCount;
    categories.set(doc.category, (categories.get(doc.category) ?? 0) + 1);
    dates.set(doc.updatedAt, (dates.get(doc.updatedAt) ?? 0) + 1);
    for (const domain of doc.domains) {
      domains.set(domain, (domains.get(domain) ?? 0) + 1);
    }
  }

  return {
    documentCount: perDocument.length,
    entryCount: entries,
    uniqueCategories: categories.size,
    uniqueDomains: domains.size,
    categories: Object.fromEntries([...categories].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))),
    updatedAt: Object.fromEntries([...dates].sort()),
    topDomains: [...domains].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10)
      .map(([domain, count]) => ({ domain, count })),
    documents: perDocument,
  };
}
