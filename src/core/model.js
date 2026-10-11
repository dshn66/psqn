import { validateDocument } from './validator.js';
import { countCharacters } from './text.js';
import { assertArray } from '../utils/assert.js';

/**
 * Document model helpers and summary statistics.
 */

export function createDocument(fields) {
  return validateDocument({ category: '未分类', theme: '', file: '<memory>', ...fields });
}

