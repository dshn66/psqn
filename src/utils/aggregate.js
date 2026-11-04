import { DEFAULT_TOP_DOMAINS } from '../adapters/constants.js';
import { extractHostname } from '../adapters/url.js';
import { countCharacters } from '../adapters/text.js';

/**
 * Merged count/frequency aggregation helpers shared by document, corpus,
 * index and report services.
 *
 * Contract:
 * - `tally(iterable, keyFn)` returns a Map of key -> count (insertion order).
 * - `sortByCount(map)` returns `[key, count]` sorted by descending count, then
 *   ascending locale-aware key, so output is deterministic across runs.
 * - `topEntries(map, limit)` returns `{ key, count }` objects, capped at limit.
 */

export function tally(items, keyFn) {
  const counts = new Map();
  for (const item of items) {
    const key = keyFn(item);
    if (key === undefined || key === null) continue;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

export function sortByCount(counts) {
  return [...counts].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), 'en'));
}

export function topEntries(counts, limit = DEFAULT_TOP_DOMAINS) {
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new RangeError('limit must be a positive safe integer');
  }
  return sortByCount(counts).slice(0, limit).map(([key, count]) => ({ key, count }));
}

/**
 * Compute per-document metrics from an already validated document record.
 * Domain extraction uses the canonical URL adapter rather than duplicating
 * `new URL(...)` parsing in the model service.
 */
export function summarizeDocument(doc) {
  const hosts = doc.entries.map((entry) => extractHostname(entry.url)).filter(Boolean);
  const domainCounts = tally(hosts, (host) => host);
  const summaryChars = countCharacters(doc.summary);
  const bodyChars = countCharacters(doc.body);
  return {
    file: doc.file,
    title: doc.title,
    updatedAt: doc.updatedAt,
    category: doc.category,
    entryCount: doc.entries.length,
    uniqueUrls: new Set(doc.entries.map((entry) => entry.url)).size,
    domainCount: domainCounts.size,
    domains: [...domainCounts.keys()].sort((a, b) => a.localeCompare(b, 'en')),
    summaryChars,
    bodyChars,
    totalChars: summaryChars + bodyChars
      + doc.entries.reduce((sum, entry) => sum + countCharacters(entry.headline), 0),
  };
}
