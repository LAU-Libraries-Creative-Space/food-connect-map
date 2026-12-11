import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {PUBLIC_FILES, assertPublicInventory} from './public-inventory.mjs';
import {assetIntegrity} from './pages-integrity.mjs';

const root = fileURLToPath(new URL('../github-pages/', import.meta.url));
const info = JSON.parse(await fs.readFile(path.join(root,'build-info.json'),'utf8'));
assert.match(info.revision, /^[a-f0-9]{12}$/);
assert.match(info.basePath, /^\/(?:[A-Za-z0-9._~-]+\/)*$/);
assert.ok(!info.basePath.split('/').some(part => part === '.' || part === '..'));
const originals = PUBLIC_FILES.filter(file => file !== 'assets/visitor-tracking.js');
const versioned = originals.filter(file => /^assets\/.*\.(js|css)$/.test(file))
  .map(file => file.replace(/\.(js|css)$/, '-' + info.revision + '.$1'));
await assertPublicInventory(root, [...originals, ...versioned, 'build-info.json', '.nojekyll']);
const html = await fs.readFile(path.join(root,'index.html'),'utf8');
for (const [name, attribute, expected] of [
  [info.main,'src','index-C_9D0gYg-' + info.revision + '.js'],
  [info.stylesheet,'href','index-iZUFSccV-' + info.revision + '.css']
]) {
  assert.equal(name,expected);
  const hash = await assetIntegrity(path.join(root,'assets',name));
  assert.ok(html.includes(attribute + '="' + info.basePath + 'assets/' + name + '" integrity="' + hash + '"'));
}
for (const name of ['index.html','terms.html']) {
  const page = await fs.readFile(path.join(root,name),'utf8');
  const policy = page.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/);
  assert.ok(policy, 'CSP missing from ' + name);
  assert.ok(!policy[1].includes("'unsafe-inline'") && !policy[1].includes("'unsafe-eval'"));
}
console.log('Verified reviewed public inventory, entry asset hashes and CSP.');
