import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TESTS_DIR = path.join(ROOT_DIR, 'tests');

const testFiles = fs
  .readdirSync(TESTS_DIR)
  .filter((name) => name.endsWith('.test.ts') || name.endsWith('.test.mjs'))
  .sort()
  .map((name) => path.join(TESTS_DIR, name));

if (testFiles.length === 0) {
  console.error('No test files found in tests/.');
  process.exit(1);
}

const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shortstudy-tests-'));

try {
  await build({
    entryPoints: testFiles,
    outdir: outDir,
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: ['node20'],
    external: ['firebase-admin'],
    outExtension: { '.js': '.mjs' },
    sourcemap: 'inline',
    logLevel: 'silent'
  });

  const builtFiles = fs
    .readdirSync(outDir)
    .filter((f) => f.endsWith('.mjs'))
    .map((f) => path.join(outDir, f));

  const res = spawnSync(process.execPath, ['--test', ...builtFiles], {
    cwd: ROOT_DIR,
    stdio: 'inherit'
  });

  process.exitCode = res.status ?? 1;
} finally {
  fs.rmSync(outDir, { recursive: true, force: true });
}
