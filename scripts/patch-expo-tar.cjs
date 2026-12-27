// SDK 54 pipes npm templates into a tar v7 writable. With v8 the last
// pipeline stage must pass the incoming iterable to extract() and await it.
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const fromExpo = createRequire(require.resolve('expo/package.json'));
const cli = path.dirname(fromExpo.resolve('@expo/cli/package.json'));
const target = path.join(cli, 'build/src/utils/npm.js');
const before = 'await pipeline(stream, transformStream, (0, _tar().extract)({';
const after = 'await pipeline(stream, transformStream, async input => (0, _tar().extract)({ input,';
const source = fs.readFileSync(target, 'utf8');
if (!source.includes(after)) {
  if (!source.includes(before)) {
    throw new Error('Expo CLI template extraction changed. Review the tar v8 patch.');
  }
  fs.writeFileSync(target, source.replace(before, after));
}
