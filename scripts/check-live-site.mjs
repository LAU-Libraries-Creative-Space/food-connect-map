import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {PUBLIC_FILES,assertPublicInventory} from './public-inventory.mjs';
import {verifyLiveFile} from './live-integrity.mjs';

const root=fileURLToPath(new URL('../github-pages/',import.meta.url));
const info=JSON.parse(await fs.readFile(path.join(root,'build-info.json'),'utf8'));
assert.equal(info.basePath,'/food-connect-map/');
assert.match(info.revision,/^[a-f0-9]{12}$/);
const originals=PUBLIC_FILES.filter(file=>file!=='assets/visitor-tracking.js');
const versioned=originals.filter(file=>/^assets\/.*\.(js|css)$/.test(file))
  .map(file=>file.replace(/\.(js|css)$/,'-'+info.revision+'.$1'));
const files=[...originals,...versioned,'build-info.json'];
await assertPublicInventory(root,[...files,'.nojekyll']);
const expected=await Promise.all(files.map(async file=>[file,await fs.readFile(path.join(root,file))]));
let error;
for(let attempt=1;attempt<=5;attempt++){
  try {
    // Limit parallel requests to avoid unnecessary pressure on the public host.
    for(let i=0;i<expected.length;i+=4) {
      const results=await Promise.allSettled(expected.slice(i,i+4).map(([file,bytes])=>verifyLiveFile(file,bytes)));
      const failed=results.find(result=>result.status==='rejected');
      if(failed)throw failed.reason;
    }
    console.log('Verified '+files.length+' public files against the trusted build.');
    error=undefined;
    break;
  }catch(e){
    error=e;
    console.warn('Live verification attempt '+attempt+' failed: '+e.message);
    if(attempt<5)await new Promise(resolve=>setTimeout(resolve,15000));
  }
}
if(error)throw error;
