import test from 'node:test';
import assert from 'node:assert/strict';
import {verifyLiveFile} from '../scripts/live-integrity.mjs';

const expected=Buffer.from('trusted');
const serve=(body,headers={'content-type':'text/html'},status=200)=>async(url,options)=>{
  assert.equal(url.origin,'https://lau-libraries-creative-space.github.io');
  assert.ok(url.pathname.startsWith('/food-connect-map/'));
  assert.equal(options.redirect,'error');
  return new Response(body,{status,headers});
};
test('accepts exact trusted response',async()=>{
  await verifyLiveFile('index.html',expected,{fetchImpl:serve(expected)});
});
test('rejects altered same-length bytes, oversized bodies, wrong MIME and missing responses',async()=>{
  await assert.rejects(verifyLiveFile('index.html',expected,{fetchImpl:serve('changed')}),/Published content mismatch/);
  await assert.rejects(verifyLiveFile('index.html',expected,{fetchImpl:serve('longer than trusted')}),/Unexpected response size/);
  await assert.rejects(verifyLiveFile('index.html',expected,{fetchImpl:serve(expected,{'content-type':'text/plain'})}),/Invalid HTML content type/);
  await assert.rejects(verifyLiveFile('index.html',expected,{fetchImpl:serve('Not found',{'content-type':'text/html'},404)}),/Unexpected HTTP status/);
});
test('rejects paths outside the published directory',async()=>{
  for(const name of ['../secret','https://example.org/','//example.org/','assets/../file.js','assets/%2e%2e/file.js']){
    await assert.rejects(verifyLiveFile(name,expected,{fetchImpl:()=>{throw Error('Unexpected network request')}}),{name:'AssertionError'});
  }
});
