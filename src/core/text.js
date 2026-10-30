/**
 * Backward-compatible text facade over src/utils/text.js.
 * All text helpers now enforce typed boundary validation and share the
 * central limits from src/config/constants.js.
 */

export {
  normalizeText,
  collapseWhitespace,
  countCharacters,
  tokenize,
  truncateText,
} from '../utils/text.js';
