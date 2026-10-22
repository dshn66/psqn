import { tokenize, truncateText } from './text.js';
import { validateSearchOptions } from './validator.js';
import { assertArray, clampInteger } from '../utils/assert.js';

/**
 * In-memory search index over digest entries.
 *
 * Postings are stored per entry rather than per document paragraph: the
 * headline and URL are the searchable fields for each of the 400 digest
 * items, which keeps the index compact and queries fast on large corpora.
 */

const FIELD_WEIGHTS = Object.freeze({ title: 4, headline: 3, summary: 2, body: 1, url: 1 });

function entryFields(doc, entry) {
  return {
    title: doc.title,
    headline: entry.headline,
    url: entry.url,
    summary: doc.summary,
    body: doc.body,
  };
}

export function buildIndex(documents) {
  assertArray(documents, 'documents');
  const byToken = new Map();
  const byField = new Map();
  const records = [];

  for (const doc of documents) {
    for (const entry of doc.entries) {
      const record = {
        file: doc.file,
        title: doc.title,
        updatedAt: doc.updatedAt,
        category: doc.category,
        ...entry,
      };
      const recordId = records.length;
      records.push(record);

      for (const [field, value] of Object.entries(entryFields(doc, entry))) {
        let fieldSet = byField.get(field);
        if (!fieldSet) {
          fieldSet = new Set();
          byField.set(field, fieldSet);
        }
        for (const token of tokenize(value)) {
          fieldSet.add(token);
          let posting = byToken.get(token);
          if (!posting) {
            posting = new Map();
            byToken.set(token, posting);
          }
          let bucket = posting.get(recordId);
          if (!bucket) {
            bucket = new Set();
            posting.set(recordId, bucket);
          }
          bucket.add(field);
        }
      }
    }
  }
  return { records, byToken, byField, documentCount: documents.length };
}

export function searchIndex(index, options = {}) {
  const { query = '' } = validateSearchOptions(options);
  const limit = clampInteger(options.limit ?? 20, 1, 1000, 20);
  const offset = clampInteger(options.offset ?? 0, 0, 100000, 0);
  const field = options.field ?? 'all';
  if (!index || !Array.isArray(index.records) || !(index.byToken instanceof Map)) {
    throw new TypeError('index must be created by buildIndex');
  }
  const tokens = [...new Set(tokenize(query))];
  if (tokens.length === 0) {
    return { total: 0, offset, limit, results: [] };
  }

  const allowed = field === 'all' ? null : (index.byField?.get(field) ?? new Set());
  const scores = new Map();
  for (const token of tokens) {
    const posting = index.byToken.get(token);
    if (!posting) continue;
    for (const [recordId, fields] of posting) {
      let score = 0;
      let matched = 0;
      for (const f of fields) {
        if (allowed && !allowed.has(f)) continue;
        score += FIELD_WEIGHTS[f] ?? 1;
        matched += 1;
      }
      if (matched === 0) continue;
      const current = scores.get(recordId) ?? { score: 0, matched: 0 };
      current.score += score;
      current.matched += 1;
      scores.set(recordId, current);
    }
  }

  const ranked = [...scores]
    .map(([recordId, { score, matched }]) => ({ record: index.records[recordId], score, matched }))
    .sort((a, b) => b.score - a.score || b.matched - a.matched
      || a.record.file.localeCompare(b.record.file, 'en') || a.record.line - b.record.line);

  return {
    total: ranked.length,
    offset,
    limit,
    results: ranked.slice(offset, offset + limit).map(({ record, score, matched }) => ({
      ...record,
      score,
      matched,
      excerpt: truncateText(record.headline, options.excerptLength ?? 120),
    })),
  };
}

export function findDuplicates(index) {
  if (!index || !Array.isArray(index.records)) {
    throw new TypeError('index must be created by buildIndex');
  }
  const byUrl = new Map();
  for (const record of index.records) {
    const bucket = byUrl.get(record.url) ?? [];
    bucket.push({ file: record.file, headline: record.headline, line: record.line });
    byUrl.set(record.url, bucket);
  }
  return [...byUrl]
    .filter(([, occurrences]) => occurrences.length > 1)
    .map(([url, occurrences]) => ({ url, count: occurrences.length, occurrences }))
    .sort((a, b) => b.count - a.count || a.url.localeCompare(b.url, 'en'));
}
