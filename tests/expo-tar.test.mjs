import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const fromExpo = createRequire(createRequire(import.meta.url).resolve('expo/package.json'));
const fromCli = createRequire(fromExpo.resolve('@expo/cli/package.json'));
const { extractLocalNpmTarballAsync } = fromCli('./build/src/utils/npm.js');

test('Expo CLI extracts a local template, renames gitignore and preserves the archive checksum', async t => {
  const root = await mkdtemp(join(tmpdir(), 'cravemap-expo-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const file = join(root, 'template.tgz');
  const cwd = join(root, 'output');
  await mkdir(join(root, 'package'));
  await writeFile(join(root, 'package', 'gitignore'), 'node_modules/\n');
  await fromCli('tar').create({ cwd: root, file, gzip: true }, ['package/gitignore']);

  const checksum = await extractLocalNpmTarballAsync(file, { cwd, checksumAlgorithm: 'sha256' });
  assert.equal(checksum, createHash('sha256').update(await readFile(file)).digest('hex'));
  assert.equal(await readFile(join(cwd, '.gitignore'), 'utf8'), 'node_modules/\n');
});
