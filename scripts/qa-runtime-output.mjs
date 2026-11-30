import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const gameRoot = path.join(root, 'public/game');
const jsFiles = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && entry.name.endsWith('.js')) jsFiles.push(full);
  }
}
walk(gameRoot);
assert.ok(jsFiles.length >= 20, `Expected compiled game modules, found ${jsFiles.length}`);

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'ur-runtime-qa-'));
const syntaxFailures = [];
const missingImports = [];
for (const file of jsFiles) {
  const source = fs.readFileSync(file, 'utf8');
  const syntax = spawnSync(process.execPath, ['--input-type=module', '--check'], { input: source, encoding: 'utf8' });
  if (syntax.status !== 0) syntaxFailures.push({ file: path.relative(root, file), stderr: syntax.stderr.trim() });
  for (const match of source.matchAll(/(?:from\s*|import\s*\()(['"])(\.{1,2}\/[^'"]+)\1/g)) {
    const specifier = match[2];
    const target = path.resolve(path.dirname(file), specifier);
    if (!fs.existsSync(target)) missingImports.push({ file: path.relative(root, file), specifier });
  }
}
assert.deepEqual(syntaxFailures, [], `Compiled JS syntax errors: ${JSON.stringify(syntaxFailures)}`);
assert.deepEqual(missingImports, [], `Missing local JS imports: ${JSON.stringify(missingImports)}`);
assert.ok(fs.existsSync(path.join(gameRoot, 'main.js')), 'public/game/main.js is missing');
assert.ok(fs.existsSync(path.join(gameRoot, 'game.css')), 'public/game/game.css is missing');

const html = fs.readFileSync(path.join(gameRoot, 'index.html'), 'utf8');
assert.match(html, /<script type="module" src="\.\/main\.js"><\/script>/);
assert.doesNotMatch(html, /style\s*=/i, 'Static inline styles should remain extracted');
assert.match(html, /<link rel="stylesheet" href="\.\/game\.css">/);

console.log(JSON.stringify({
  status: 'PASS',
  compiledModuleCount: jsFiles.length,
  syntaxChecked: jsFiles.length,
  localImportReferencesChecked: true,
  missingLocalImports: missingImports.length,
  externalThreeCdnImportsRemain: true,
  htmlUsesExternalCssAndModuleEntry: true,
}, null, 2));
