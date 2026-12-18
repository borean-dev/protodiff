#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { diffProto, fails } from './engine/diff.ts';
import { formats, formatReport, type Format } from './engine/export.ts';
import { serveMcp } from './mcp.ts';

const usage = `ProtoDiff 1.0.0\n  protodiff diff old.proto new.proto [--format ${formats.join('|')}] [--fail-on breaking|risky]\n  protodiff mcp`;
try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      format: { type: 'string', default: 'text' },
      'fail-on': { type: 'string', default: 'breaking' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  const [command, oldFile, newFile] = positionals;
  const threshold = values['fail-on'],
    format = values.format as Format;
  if (values.help) console.log(usage);
  else if (command === 'mcp' && positionals.length === 1) serveMcp();
  else if (
    command === 'diff' &&
    positionals.length === 3 &&
    formats.includes(format) &&
    (threshold === 'breaking' || threshold === 'risky')
  ) {
    const report = diffProto(readFileSync(oldFile, 'utf8'), readFileSync(newFile, 'utf8'));
    console.log(formatReport(report, format, newFile));
    process.exitCode = fails(report, threshold) ? 1 : 0;
  } else throw new Error(usage);
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Invalid input');
  process.exitCode = 2;
}
