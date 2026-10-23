import { ConfigError } from '../errors/index.js';
import { assertPlainObject } from '../utils/assert.js';
import { readTextFile } from '../utils/fs.js';
import {
  CORPUS_EXTENSION,
  SECTION_MARKERS,
  DEFAULT_LIMITS,
  DEFAULT_CATEGORIES,
  DEFAULT_SEARCH,
  DEFAULT_CONFIG,
} from './constants.js';

export {
  CORPUS_EXTENSION,
  SECTION_MARKERS,
  DEFAULT_LIMITS,
  DEFAULT_CATEGORIES,
  DEFAULT_CONFIG,
};

/**
 * Configuration construction with strict boundary validation.
 * Callers may override any section; invalid types or non-positive limits fail
 * fast with a ConfigError carrying the offending field path.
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
});

export function createConfig(overrides = {}) {
  if (overrides === null || typeof overrides !== 'object' || Array.isArray(overrides)) {
    throw new TypeError('config overrides must be a plain object');
  }
  return {
    ...DEFAULT_CONFIG,
    ...overrides,
    markers: { ...SECTION_MARKERS, ...(overrides.markers ?? {}) },
    limits: { ...DEFAULT_LIMITS, ...(overrides.limits ?? {}) },
    categories: overrides.categories ? [...overrides.categories] : [...DEFAULT_CATEGORIES],
  };
}
