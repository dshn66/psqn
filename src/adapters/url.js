/**
 * URL validation and hostname extraction adapter.
 * Single canonical implementation used by validation, document statistics and
 * search/deduplication services.
 */

const HTTP_URL = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;

export function isValidHttpUrl(value) {
  if (typeof value !== 'string' || !HTTP_URL.test(value)) return false;
  try {
    const url = new URL(value);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname.length > 0;
  } catch {
    return false;
  }
}

export function extractHostname(value) {
  if (!isValidHttpUrl(value)) return undefined;
  try {
    return new URL(value).hostname;
  } catch {
    return undefined;
  }
}
