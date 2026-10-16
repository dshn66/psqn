import { corpusStats } from './model.js';
import { findDuplicates } from './index.js';
import { assertArray, assertNonEmptyString } from '../utils/assert.js';

/**
 * Human-readable report generation.
 */

export function buildReport(documents, { loadErrors = [], index = null, title = 'PSQN 语料库基线报告' } = {}) {
  assertArray(documents, 'documents');
  assertArray(loadErrors, 'loadErrors');
  assertNonEmptyString(title, 'title');
  const stats = corpusStats(documents);
  const duplicates = index ? findDuplicates(index) : [];
  return {
    title,
    generatedAt: new Date().toISOString(),
    ...stats,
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
