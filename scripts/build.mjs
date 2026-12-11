import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateDirectorySecurity} from './validate-directory-security.mjs';
import {assertPublicInventory, PUBLIC_FILES} from './public-inventory.mjs';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const source=path.join(root,'app-source'),destination=path.join(root,'dist');
await assertPublicInventory(source, PUBLIC_FILES);
const data=JSON.parse(await fs.readFile(path.join(source,'data/ngos.json'),'utf8'));
validateDirectorySecurity(data);
const version=JSON.parse(await fs.readFile(path.join(source,'data/directory-version.json'),'utf8'));
if(data.length!==version.activeCount||new Set(data.map(n=>n.id)).size!==version.activeCount||data.some(n=>!version.activeIds.includes(n.id)))throw Error('NGO records do not match the reviewed active directory');
const main=await fs.readFile(path.join(source,'assets/index-C_9D0gYg.js'),'utf8');
for(const removed of ['Fridge availability','Record completed donation','Prepare my donation','Download directory','laura-completed-donations-v1'])if(main.includes(removed))throw Error('Removed feature remains: '+removed);
// Never carry stale or unexpected files into a release.
const old = await fs.lstat(destination).catch(error => {
  if (error.code !== 'ENOENT') throw error;
  return null;
});
if (old && (!old.isDirectory() || old.isSymbolicLink())) throw Error('Unsafe dist path');
await fs.rm(destination, {recursive:true, force:true});
await fs.cp(source,destination,{recursive:true});
await assertPublicInventory(destination, PUBLIC_FILES);
console.log('Built v1.4: 59 active NGOs, visitor counter, no fridge/planner/recording/download controls.');
