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

