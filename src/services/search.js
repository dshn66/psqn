import { tokenize, truncateText } from '../adapters/text.js';
import { FIELD_WEIGHTS, DEFAULT_SEARCH, DEFAULT_LIMITS } from '../adapters/constants.js';
import { validateSearchOptions } from '../adapters/document.js';
import { clampInteger } from '../adapters/assert.js';
import { assertIndex } from './index.js';

/**
 * Search service over a SearchIndex produced by buildIndex.
 *
 * Contract: validates options with the canonical validator, tokenizes `query`
 * once, aggregates weighted field scores per record and returns a deterministic
 * `{ total, offset, limit, results }` page. Ties break by score, matched token
 * count, file name and line number.
 */

export function searchIndex(index, options = {}) {
  const { query = '' } = validateSearchOptions(options);
  const limit = clampInteger(
    options.limit ?? DEFAULT_SEARCH.limit,
    1,
    DEFAULT_LIMITS.maxSearchLimit,
    DEFAULT_SEARCH.limit,
  );
  const offset = clampInteger(
    options.offset ?? DEFAULT_SEARCH.offset,
    0,
    DEFAULT_LIMITS.maxSearchOffset,
    DEFAULT_SEARCH.offset,
  );
  const field = options.field ?? DEFAULT_SEARCH.field;
  const excerptLength = clampInteger(
    options.excerptLength ?? DEFAULT_SEARCH.excerptLength,
    1,
    DEFAULT_LIMITS.maxExcerptLength,
    DEFAULT_SEARCH.excerptLength,
  );
  assertIndex(index);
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
      excerpt: truncateText(record.headline, excerptLength),
    })),
  };
}
