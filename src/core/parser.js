import { createConfig } from '../config/defaults.js';
import { DocumentParseError } from './errors.js';
import { normalizeText } from './text.js';
import { assertNonEmptyString } from '../utils/assert.js';

/**
 * Parse one AI Builders Digest markdown document into a structured record.
 * Expected layout: title, 更新时间, 栏目, 摘要 section, 正文 section,
 * digest marker, optional category headings, and 「headline + ｜来源：url」 pairs.
 */

const CATEGORY_HEADING = /^\s*([一二三四五六七八九十百]+、[^\n]{1,60})\s*$/;

