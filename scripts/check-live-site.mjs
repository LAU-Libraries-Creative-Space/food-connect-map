import assert from 'node:assert/strict';
const base='https://lau-libraries-creative-space.github.io/food-connect-map/';
async function get(relative,type) {
  const url=new URL(relative,base);
  assert.equal(url.origin,new URL(base).origin);
  assert.ok(url.pathname.startsWith(new URL(base).pathname));
  const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(20000),cache:'no-store'});
  assert.equal(response.status,200,'Unexpected HTTP status for '+relative);
  assert.ok(response.headers.get('content-type')?.includes(type),'Unexpected content type for '+relative);
  return response;
}
const home=await (await get('','text/html')).text();
assert.match(home,/<title>FoodConnect<\/title>/i);
assert.match(home,/<meta http-equiv="Content-Security-Policy"/i);
const terms=await (await get('terms.html','text/html')).text();
assert.match(terms,/<title>Terms \| FoodConnect<\/title>/i);
const info=await (await get('build-info.json','application/json')).json();
assert.match(info.revision,/^[a-f0-9]{12}$/);
assert.equal(info.main,'index-C_9D0gYg-'+info.revision+'.js');
assert.equal(info.stylesheet,'index-iZUFSccV-'+info.revision+'.css');
for (const [name,type] of [[info.main,'javascript'],[info.stylesheet,'text/css']]) {
  const response=await get('assets/'+name,type);
  await response.body?.cancel();
}
const records=await (await get('data/ngos.json','application/json')).json();
assert.ok(Array.isArray(records)&&records.length>0);
console.log('FoodConnect HTTPS, published security policy, Terms, assets and directory available.');
