import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const manifest = JSON.parse(await readFile(resolve('dist/.vite/manifest.json'), 'utf8'));
const entries = Object.entries(manifest);
const home = entries.find(([key, item]) => key === 'index.html' || item.src === 'index.html' || key.endsWith('/index.html'));
const assistant = entries.find(([key, item]) =>
  key.endsWith('src/features/assistant.js')
  || key === 'src/features/assistant.js'
  || item.src?.endsWith('src/features/assistant.js')
);

assert.ok(home?.[1]?.file, 'homepage must be present in the production manifest');
assert.ok(home[1].isEntry, 'homepage HTML must remain a production entry');
assert.ok(assistant?.[1]?.file, 'assistant must be emitted as a separate production chunk');

const staticFiles = new Set();
const staticKeys = new Set();
const dynamicEdges = new Set();

function collectInitialGraph(key) {
  if (staticKeys.has(key)) return;
  const item = manifest[key];
  if (!item) return;
  staticKeys.add(key);
  if (item.file) staticFiles.add(item.file);
  for (const dynamicKey of item.dynamicImports || []) dynamicEdges.add(dynamicKey);
  for (const importedKey of item.imports || []) collectInitialGraph(importedKey);
}

collectInitialGraph(home[0]);
const assistantKey = assistant[0];
const assistantIsLazy = dynamicEdges.has(assistantKey)
  || [...dynamicEdges].some((key) => key.endsWith('src/features/assistant.js') || key.endsWith('/assistant.js'));

assert.ok(assistantIsLazy, 'homepage import graph must reach the assistant only through a dynamic import');
assert.ok(!staticFiles.has(assistant[1].file), 'assistant chunk must not be in the initial public JS graph');

let rawBytes = 0;
let gzipBytes = 0;
for (const file of staticFiles) {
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
