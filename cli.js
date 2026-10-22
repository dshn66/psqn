#!/usr/bin/env node
import { loadCorpus, buildIndex, corpusStats, searchIndex, formatReport, buildReport, formatError, validateSearchOptions } from './index.js';

const USAGE = `Usage: node cli.js <command> [options]

Commands:
  validate [dir]              Parse all markdown docs and report errors
  stats [dir]                 Print corpus statistics (JSON)
  search <query> [dir]        Search digest entries
  report [dir] [--out <file>] Generate a Markdown report (default: stdout)

Options:
  --strict        Stop on the first parse error
  --recursive     Include subdirectories
  --limit <n>     Max search results (default: 20)
  --offset <n>    Result offset (default: 0)
  --field <name>  Search field: all|title|summary|body|headline|url
  --help, -h      Show this help
`;

function parseArgs(argv) {
  const positional = [];
  const options = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--strict') {
      options.strict = true;
    } else if (arg === '--recursive') {
      options.recursive = true;
    } else if (arg === '--out' || arg === '--limit' || arg === '--offset' || arg === '--field') {
      const value = argv[++i];
      if (value === undefined || value.startsWith('--')) {
        throw new Error(`Option ${arg} requires a value`);
      }
      options[arg.slice(2)] = value;
    } else if (arg.startsWith('--')) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      positional.push(arg);
    }
  }
  return { positional, options };
}

function numberOption(value, name) {
  if (value === undefined) return undefined;
  const n = Number(value);
  if (!Number.isSafeInteger(n)) {
    throw new Error(`--${name} must be an integer`);
  }
  return n;
}
