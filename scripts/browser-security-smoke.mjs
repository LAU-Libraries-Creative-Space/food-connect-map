import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=fileURLToPath(new URL('../github-pages/',import.meta.url));
const prefix='/food-connect-map/';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.geojson':'application/geo+json','.png':'image/png'};
const server=http.createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,'http://localhost');
    if (!['GET','HEAD'].includes(req.method)||!url.pathname.startsWith(prefix)) {res.writeHead(404).end();return;}
    const file=path.resolve(root,decodeURIComponent(url.pathname.slice(prefix.length))||'index.html');
    if (!file.startsWith(path.resolve(root)+path.sep)) {res.writeHead(404).end();return;}
    const body=await fs.readFile(file);
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff'});
    res.end(req.method==='HEAD'?undefined:body);
  } catch {res.writeHead(404).end();}
});
const modulePath=process.env.PLAYWRIGHT_MODULE;
if (!modulePath) throw Error('Set PLAYWRIGHT_MODULE to the installed Playwright module entry file');
const {chromium}=await import(pathToFileURL(modulePath).href);
let browser;
try {
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
  const base='http://127.0.0.1:'+server.address().port+prefix;
  browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const context=await browser.newContext({viewport:{width:1440,height:1000}});
  // Never send synthetic CI visits to production analytics.
  await context.route('https://static.cloudflareinsights.com/**',route=>route.fulfill({contentType:'text/javascript',body:'// CI analytics stub'}));
  const page=await context.newPage();
  const problems=[];
  page.on('pageerror',error=>problems.push(error.message));
  page.on('console',message=>{
    if (/content security policy|integrity attribute|failed to find a valid digest/i.test(message.text())) problems.push(message.text());
  });
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.getByRole('textbox',{name:'Search NGOs, towns or districts'}).waitFor({timeout:45000});
  const search=page.getByRole('textbox',{name:'Search NGOs, towns or districts'});
  await search.fill('zzzz-foodconnect-smoke-no-match');
  assert.equal(await search.inputValue(),'zzzz-foodconnect-smoke-no-match');
  await search.fill('');
  for (const name of ['Map','3D atlas']) {
    const button=page.getByRole('button',{name,exact:true}).first();
    await button.click();
    await page.waitForFunction(label=>Array.from(document.querySelectorAll('.mode-toggle button')).some(el=>el.textContent.trim()===label&&el.classList.contains('active')),name,{timeout:30000});
    await page.locator('.map-panel canvas').first().waitFor({state:'visible',timeout:45000});
    assert.ok(await button.evaluate(el=>el.classList.contains('active')),name+' unexpectedly fell back');
  }
  await page.goto(base+'terms.html',{waitUntil:'domcontentloaded'});
  await page.getByRole('heading',{name:'Terms',exact:true}).waitFor();
  assert.deepEqual(problems,[],'Unexpected JavaScript/CSP/SRI errors');
  // The test intentionally inserts harmless inline JS and expects CSP to stop it.
  const inlineRan=await page.evaluate(async()=>{
    const script=document.createElement('script');
    script.textContent='window.__foodconnectInlineProbe = true';
    document.head.append(script);
    await new Promise(resolve=>setTimeout(resolve,100));
    script.remove();
    return window.__foodconnectInlineProbe===true;
  });
  assert.equal(inlineRan,false,'Inline scripts must be blocked');
  console.log('Browser smoke passed: directory search, map and atlas canvas, Terms, CSP and entry integrity.');
} finally {
  await browser?.close();
  if (server.listening) await new Promise(resolve=>server.close(resolve));
}
