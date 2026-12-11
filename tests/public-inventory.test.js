import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {assertPublicInventory, PUBLIC_FILES} from '../scripts/public-inventory.mjs';
import {addEntryIntegrity, assetIntegrity} from '../scripts/pages-integrity.mjs';
import {fileURLToPath} from 'node:url';
test('actual reviewed source matches the public file inventory', async () => {
  await assertPublicInventory(fileURLToPath(new URL('../app-source/', import.meta.url)), PUBLIC_FILES);
});
test('publication rejects extra files, missing files and symlinks', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(),'foodconnect-inventory-'));
  t.after(() => fs.rm(root,{recursive:true,force:true}));
  await fs.writeFile(path.join(root,'index.html'),'test');
  await assertPublicInventory(root,['index.html']);
  await fs.writeFile(path.join(root,'.env'),'dummy');
  await assert.rejects(assertPublicInventory(root,['index.html']),/Unexpected public file/);
  await fs.unlink(path.join(root,'.env'));
  await assert.rejects(assertPublicInventory(root,['index.html','terms.html']),/Missing public files/);
  // Symlink creation may need extra permissions on Windows.
  if (process.platform !== 'win32') {
    await fs.symlink('index.html',path.join(root,'alias.html'));
    await assert.rejects(assertPublicInventory(root,['index.html','alias.html']),/Symlinks/);
  }
});
test('entry integrity hashes cover the final deployed bytes', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(),'foodconnect-integrity-'));
  t.after(() => fs.rm(root,{recursive:true,force:true}));
  await fs.mkdir(path.join(root,'assets'));
  const js='main.js',css='main.css';
  const jsPath=path.join(root,'assets',js),cssPath=path.join(root,'assets',css);
  await fs.writeFile(jsPath,'export const answer=42;');
  await fs.writeFile(cssPath,'body {color:black}');
  await fs.writeFile(path.join(root,'index.html'),'<script src="/food-connect-map/assets/main.js"></script><link href="/food-connect-map/assets/main.css">');
  await addEntryIntegrity(root,'/food-connect-map/',new Map([['index-C_9D0gYg.js',js],['index-iZUFSccV.css',css]]));
  const html=await fs.readFile(path.join(root,'index.html'),'utf8');
  const before=await assetIntegrity(jsPath);
  assert.ok(html.includes('integrity="'+before+'"'));
  assert.ok(html.includes('integrity="'+await assetIntegrity(cssPath)+'"'));
  await fs.writeFile(jsPath,'changed');
  assert.notEqual(await assetIntegrity(jsPath),before);
});
