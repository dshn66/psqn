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
