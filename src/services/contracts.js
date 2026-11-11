/**
 * Interface contracts for the psqn service layer.
 *
 * Every service consumes only adapters (/src/adapters/) and shared helpers
 * (/src/utils/), and exposes a narrow, documented entry point. Data shapes
 * below are JSDoc typedefs so callers can type-check against them without
 * extra dependencies.
 */

/**
 * @typedef {object} DigestEntry
 * @property {string} headline   Non-empty headline text.
 * @property {string} url        Valid http(s) source URL.
 * @property {number} line       1-based line number in the source document.
 */

/**
 * @typedef {object} DocumentRecord
 * @property {string} file        Source path or '<memory>'.
 * @property {string} title       First non-empty line of the document.
 * @property {string} updatedAt   Value following '更新时间：'.
 * @property {string} column      Column name (theme split out).
 * @property {string} theme       Text following '主题：', or ''.
 * @property {string} summary     Trimmed paragraphs in the 摘要 section.
 * @property {string} body        Trimmed paragraphs in the 正文 section.
 * @property {string} category    First Chinese-numbered category heading or '未分类'.
 * @property {DigestEntry[]} entries
 */

/**
 * @typedef {object} LoadResult
 * @property {DocumentRecord[]} documents  Successfully parsed documents.
 * @property {Array<{file: string, message: string}>} errors  Non-strict load failures.
 * @property {string} root                  Source path or '<memory>'.
 */

/**
 * @typedef {object} SearchOptions
 * @property {string} [query='']      Query text; tokenized into CJK chars/bigrams and ASCII words.
 * @property {number} [limit=20]      Positive integer, clamped to maxSearchLimit (1000).
 * @property {number} [offset=0]      Non-negative integer, clamped to maxSearchOffset (100000).
 * @property {'all'|'title'|'summary'|'body'|'headline'|'url'} [field='all']
 * @property {number} [excerptLength=120]
 */

/**
 * @typedef {object} SearchResult
 * @property {DocumentRecord & DigestEntry} record
 * @property {number} score     Weighted sum of matched field weights.
 * @property {number} matched   Number of distinct query tokens matched.
 * @property {string} excerpt   Truncated headline.
 */

/**
 * @typedef {object} SearchPage
 * @property {number} total
 * @property {number} offset
 * @property {number} limit
 * @property {SearchResult[]} results
 */

/**
 * @typedef {object} SearchIndex
 * @property {Array<DocumentRecord & DigestEntry>} records
 * @property {Map<string, Map<number, Set<string>>>} byToken
 * @property {Map<string, Set<string>>} byField
 * @property {number} documentCount
 */

/**
 * Service contract table:
 *
 * | Service module | Input | Output | Failure mode |
 * | --- | --- | --- | --- |
 * | corpus.js | source + CorpusOptions | LoadResult | CorpusError / DocumentParseError / FileSystemError |
 * | index.js | DocumentRecord[] | SearchIndex | ValidationError (INVALID_ARGUMENT) |
 * | search.js | SearchIndex + SearchOptions | SearchPage | ValidationError (INVALID_SEARCH_OPTIONS) |
 * | model.js | DocumentRecord / DocumentRecord[] | stats object | ValidationError (VALIDATION_FAILED) |
 * | report.js | DocumentRecord[] + ReportOptions | report object / Markdown string | ValidationError (INVALID_ARGUMENT) |
 */

export const SERVICE_CONTRACTS = Object.freeze({
  corpus: 'loadCorpus(source, options) -> LoadResult; loadCorpusFromMemory(entries, options) -> LoadResult',
  index: 'buildIndex(documents) -> SearchIndex; findDuplicates(index) -> DuplicateGroup[]',
  search: 'searchIndex(index, options) -> SearchPage',
  model: 'createDocument(fields) -> DocumentRecord; documentStats(doc) -> DocumentStats; corpusStats(documents) -> CorpusStats',
  report: 'buildReport(documents, options) -> Report; formatReport(report) -> string',
});
