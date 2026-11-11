import { DEFAULT_REPORT_TITLE, DEFAULT_TOP_DOMAINS } from '../adapters/constants.js';
import { assertArray, assertNonEmptyString } from '../adapters/assert.js';
import { corpusStats } from './model.js';
import { findDuplicates } from './index.js';

/**
 * Report generation service.
 *
 * Contract: `buildReport(documents, options)` aggregates corpus stats, load
 * errors and (when an index is supplied) duplicate URL groups into a report
 * object; `formatReport(report)` renders that object as Markdown.
 */

export function buildReport(documents, {
  loadErrors = [],
  index = null,
  title = DEFAULT_REPORT_TITLE,
  topDomains = DEFAULT_TOP_DOMAINS,
} = {}) {
  assertArray(documents, 'documents');
  assertArray(loadErrors, 'loadErrors');
  assertNonEmptyString(title, 'title');
  const stats = corpusStats(documents);
  const duplicates = index ? findDuplicates(index) : [];
  return {
    title,
    generatedAt: new Date().toISOString(),
    ...stats,
    topDomains: stats.topDomains.slice(0, topDomains),
    loadErrorCount: loadErrors.length,
    loadErrors,
    duplicateUrlCount: duplicates.length,
    duplicateUrls: duplicates,
  };
}

export function formatReport(report) {
  const lines = [
    `# ${report.title}`,
    '',
    `- 生成时间：${report.generatedAt}`,
    `- 文档数：${report.documentCount}`,
    `- 热点条目数：${report.entryCount}`,
    `- 分类数：${report.uniqueCategories}`,
    `- 域名数：${report.uniqueDomains}`,
    `- 解析失败数：${report.loadErrorCount}`,
    `- 重复来源链接数：${report.duplicateUrlCount}`,
    '',
    '## 分类分布',
    '',
  ];
  for (const [category, count] of Object.entries(report.categories)) {
    lines.push(`- ${category}: ${count}`);
  }
  lines.push('', '## 高频来源域名', '');
  for (const { domain, count } of report.topDomains) {
    lines.push(`- ${domain}: ${count}`);
  }
  if (report.loadErrors.length > 0) {
    lines.push('', '## 解析异常', '');
    for (const err of report.loadErrors) {
      lines.push(`- ${err.file}: ${err.message}`);
    }
  }
  return `${lines.join('\n')}\n`;
}
