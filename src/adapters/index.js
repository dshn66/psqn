/**
 * Low-level adapter layer: pure, sidecar-free adapters for constants, coded
 * errors, boundary assertions, text/line transformation, filesystem IO, URL
 * handling, config loading, validation and document parsing.
 *
 * Adapter contract: adapters never depend on src/services/ or src/core/ and
 * never orchestrate multi-step workflows. Services compose adapters.
 */

export * from './constants.js';
export * from './error-codes.js';
export * from './errors.js';
export * from './assert.js';
export * from './text.js';
export * from './lines.js';
export * from './fs.js';
export * from './url.js';
export * from './issues.js';
export * from './config.js';
export * from './document.js';
export * from './parser.js';
