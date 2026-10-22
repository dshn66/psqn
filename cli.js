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

export function main(argv = process.argv.slice(2), io = { log: console.log, error: console.error }) {
  let parsed;
  try {
    parsed = parseArgs(argv);
  } catch (error) {
    io.error(`${error.message}\n${USAGE}`);
    return 2;
  }
  const { positional, options } = parsed;
  const [command, ...rest] = positional;
  if (options.help || !command) {
    io.log(USAGE);
    return 0;
  }

  const commands = ['validate', 'stats', 'search', 'report'];
  if (!commands.includes(command)) {
    io.error(`Unknown command: ${command}\n${USAGE}`);
    return 2;
  }

  try {
    const searchQuery = command === 'search' ? rest[0] : undefined;
    if (command === 'search' && !searchQuery) {
      io.error('search requires a query\n' + USAGE);
      return 2;
    }
    const dir = command === 'search' ? (rest[1] ?? '.') : (rest[0] ?? '.');
    const loaded = loadCorpus(dir, { strict: options.strict, recursive: options.recursive });
    const { documents, errors } = loaded;

    if (command === 'validate') {
      io.log(JSON.stringify({
        root: dir,
        documents: documents.length,
        entries: documents.reduce((sum, doc) => sum + doc.entries.length, 0),
        errors,
      }, null, 2));
      return errors.length > 0 ? 1 : 0;
    }

    if (command === 'stats') {
      const { documents: _docs, ...summary } = corpusStats(documents);
      io.log(JSON.stringify({ root: dir, ...summary, loadErrors: errors }, null, 2));
      return 0;
    }

    if (command === 'search') {
      const searchOptions = validateSearchOptions({
        query: searchQuery,
        limit: numberOption(options.limit, 'limit'),
        offset: numberOption(options.offset, 'offset'),
        field: options.field,
      });
      const index = buildIndex(documents);
      io.log(JSON.stringify(searchIndex(index, searchOptions), null, 2));
      return 0;
    }

    const index = buildIndex(documents);
    const report = buildReport(documents, { loadErrors: errors, index });
    const output = formatReport(report);
    if (options.out) {
      // lazy import keeps startup cost low for other commands
      return import('./src/utils/fs.js').then(({ writeTextFile }) => {
        writeTextFile(options.out, output);
        io.log(`Report written to ${options.out}`);
        return 0;
      });
    }
    io.log(output.trimEnd());
    return 0;
  } catch (error) {
    io.error(formatError(error));
    return 1;
  }
}

if (process.argv[1] && import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  process.exitCode = main();
}
