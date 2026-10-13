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
