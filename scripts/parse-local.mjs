// Convert local CAPL files (UTF-8 or GBK) to UTF-8 copies and parse each with
// the tree-sitter CLI; fail if any parse error is reported.
// Usage: node scripts/parse-local.mjs "<directory-with-can-and-cin-files>"
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';

const sourceArg = process.argv[2];
if (!sourceArg) {
  console.error('Usage: node scripts/parse-local.mjs <directory>');
  process.exit(2);
}

const sourceDir = resolve(sourceArg);
const outDir = resolve('local-corpus');
mkdirSync(outDir, { recursive: true });

const files = readdirSync(sourceDir)
  .filter((name) => ['.can', '.cin'].includes(extname(name).toLowerCase()))
  .sort();

let failed = 0;
for (const name of files) {
  const bytes = readFileSync(join(sourceDir, name));
  let text;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    text = new TextDecoder('gbk').decode(bytes);
  }
  const target = join(outDir, name);
  writeFileSync(target, text, 'utf8');

  const result = spawnSync('tree-sitter', ['parse', target], { encoding: 'utf8' });
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  const problems = output.split('\n').filter((line) => /\(ERROR|\(MISSING|ERROR\]|MISSING\]/.test(line));
  if (result.status === 0 && problems.length === 0) {
    console.log(`OK   ${name}`);
  } else {
    failed += 1;
    console.log(`FAIL ${name}`);
    console.log(problems.slice(0, 8).join('\n'));
  }
}

console.log(`\n${files.length - failed}/${files.length} files parsed without errors`);
process.exit(failed === 0 ? 0 : 1);
