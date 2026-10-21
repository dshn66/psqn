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

