/**
 * Default configuration for the psqn corpus toolkit.
 * Kept free of runtime dependencies so both core modules and CLI can share it.
 */

export const CORPUS_EXTENSION = '.md';

export const SECTION_MARKERS = Object.freeze({
  updatedAt: '更新时间：',
  column: '栏目：',
  summary: '摘要',
  body: '正文',
  digest: 'AI Builders Digest 今日热点快报',
  sourcePrefix: '｜来源：',
});

export const DEFAULT_LIMITS = Object.freeze({
  maxDocumentBytes: 5 * 1024 * 1024,
  maxCorpusDocuments: 2000,
  maxSearchResults: 50,
  maxExcerptLength: 120,
});
