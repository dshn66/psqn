/**
 * Single source of truth for corpus syntax, defaults and search tuning.
 * Adapters, core, validation, services and CLI all import from here instead of
 * duplicating literals or magic numbers.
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

export const THEME_PREFIX = '主题：';

export const CATEGORY_HEADING_PATTERN = /^\s*([一二三四五六七八九十百]+、[^\n]{1,60})\s*$/;

export const DEFAULT_CATEGORY = '未分类';
export const UNKNOWN_FILE = '<memory>';
export const DEFAULT_REPORT_TITLE = 'PSQN 语料库基线报告';
export const DEFAULT_TOP_DOMAINS = 10;

export const DEFAULT_LIMITS = Object.freeze({
  maxDocumentBytes: 5 * 1024 * 1024,
  maxCorpusDocuments: 2000,
  maxSearchResults: 50,
  maxSearchLimit: 1000,
  maxSearchOffset: 100000,
  maxExcerptLength: 120,
  maxTitleLength: 200,
  maxColumnLength: 300,
  maxHeadlineLength: 500,
  maxUrlLength: 2048,
});

export const DEFAULT_SEARCH = Object.freeze({
  limit: 20,
  offset: 0,
  field: 'all',
  excerptLength: DEFAULT_LIMITS.maxExcerptLength,
});

export const SEARCH_FIELDS = Object.freeze(['all', 'title', 'summary', 'body', 'headline', 'url']);

export const INDEXABLE_FIELDS = Object.freeze(['title', 'headline', 'url', 'summary', 'body']);

export const FIELD_WEIGHTS = Object.freeze({ title: 4, headline: 3, summary: 2, body: 1, url: 1 });

export const DEFAULT_CATEGORIES = Object.freeze([
  '一、国内时政',
  '二、国际动态',
  '三、产业趋势',
  '四、技术前沿',
  '五、资本市场',
  '六、政策与监管',
  '七、企业观察',
  '八、数据安全与治理',
]);

export const DEFAULT_CONFIG = Object.freeze({
  extension: CORPUS_EXTENSION,
  markers: SECTION_MARKERS,
  limits: DEFAULT_LIMITS,
  categories: DEFAULT_CATEGORIES,
  search: DEFAULT_SEARCH,
});
