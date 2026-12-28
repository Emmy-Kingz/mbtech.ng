import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const manifestPath = resolve('dist/.vite/manifest.json');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
const entries = Object.entries(manifest);
const mainEntry = entries.find(([key, item]) => key === 'src/main.js' || item.src === 'src/main.js')?.[1];
const assistantLoader = manifest['src/features/assistant-loader.js'];
const assistantModule = manifest['src/features/assistant.js'];

assert.ok(mainEntry?.file, 'public main.js must be present in the production manifest');
assert.ok(assistantLoader, 'assistant loader module must be present in the manifest');
assert.ok(
  assistantLoader.dynamicImports?.includes('src/features/assistant.js'),
  'assistant implementation must remain a dynamic import',
);
assert.ok(assistantModule?.file, 'assistant must build into a separately addressable chunk');

const eagerFiles = new Set();
function collectImports(item) {
  if (!item || eagerFiles.has(item.file)) return;
  if (item.file) eagerFiles.add(item.file);
  for (const key of item.imports || []) collectImports(manifest[key]);
}
collectImports(mainEntry);
assert.ok(!eagerFiles.has(assistantModule.file), 'assistant chunk must not be in the initial public JS graph');

let rawBytes = 0;
let gzipBytes = 0;
for (const file of eagerFiles) {
  if (!file.endsWith('.js')) continue;
  const bytes = await readFile(resolve('dist', file));
  rawBytes += bytes.byteLength;
  gzipBytes += gzipSync(bytes).byteLength;
}

const rawBudget = 1200 * 1024;
const gzipBudget = 380 * 1024;
assert.ok(rawBytes <= rawBudget, `initial public JS is ${rawBytes} bytes; budget is ${rawBudget}`);
assert.ok(gzipBytes <= gzipBudget, `initial public JS gzip is ${gzipBytes} bytes; budget is ${gzipBudget}`);

console.log(`Initial public JS: ${(rawBytes / 1024).toFixed(1)} KiB raw, ${(gzipBytes / 1024).toFixed(1)} KiB gzip.`);
console.log('PASS assistant code is split into an on-demand chunk.');
console.log('PASS initial public JavaScript stays within the bundle budget.');
