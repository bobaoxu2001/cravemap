import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const fromExpo = createRequire(require.resolve('expo/package.json'));
const fromCli = createRequire(fromExpo.resolve('@expo/cli/package.json'));
const fromNative = createRequire(require.resolve('react-native/package.json'));

test('Expo SDK 54 can stream the first glob match and list all matches', async () => {
  const { anyMatchAsync, everyMatchAsync } = fromCli('./build/src/utils/glob.js');
  const pattern = 'src/**/revenuePolicy.ts';
  const matches = ['src/services/studio/revenuePolicy.ts'];
  assert.deepEqual(await anyMatchAsync(pattern), matches);
  assert.deepEqual(await everyMatchAsync(pattern), matches);
});

test('React Native and codegen can still discover podspecs and source files', () => {
  const cwd = dirname(require.resolve('react-native/package.json'));
  assert.ok(fromNative('glob').sync('*.podspec', { cwd }).includes('React-Core.podspec'));
  const fromCodegen = createRequire(fromNative.resolve('@react-native/codegen/package.json'));
  const files = fromCodegen('glob').sync('src/**/*{,.fb}.{js,ts,tsx}', { nodir: true });
  assert.ok(files.includes('src/services/studio/revenuePolicy.ts'));
});

test('Dev middleware and Babel can load the updated launcher and coverage filter', () => {
  const fromMiddleware = createRequire(fromCli.resolve('@react-native/dev-middleware/package.json'));
  assert.equal(typeof fromMiddleware('chromium-edge-launcher').Launcher.getFirstInstallation, 'function');
  const fromJest = createRequire(fromNative.resolve('babel-jest/package.json'));
  const fromIstanbul = createRequire(fromJest.resolve('babel-plugin-istanbul/package.json'));
  const TestExclude = fromIstanbul('test-exclude');
  const filter = new TestExclude({ include: ['src/**/*.ts'] });
  assert.equal(filter.shouldInstrument('src/services/studio/revenuePolicy.ts'), true);
  assert.equal(filter.shouldInstrument('tests/revenue-policy.test.mjs'), false);
});
