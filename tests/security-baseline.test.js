import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {validateDirectorySecurity} from '../scripts/validate-directory-security.mjs';

for (const path of ['index.html', 'app-source/index.html', 'app-source/terms.html']) {
  test(path + ' has baseline browser security policies before scripts', async () => {
    const html = await fs.readFile(new URL('../' + path, import.meta.url), 'utf8');
    const policy = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/);
    assert.ok(policy);
    assert.ok(policy[1].includes("base-uri 'self'"));
    assert.ok(policy[1].includes("object-src 'none'"));
    assert.ok(policy[1].includes("script-src 'self' https://static.cloudflareinsights.com"));
    assert.ok(policy[1].includes("worker-src 'self' blob:"));
    assert.ok(!policy[1].includes("'unsafe-inline'"));
    assert.ok(!policy[1].includes("'unsafe-eval'"));
    const script = html.indexOf('<script');
    assert.ok(script === -1 || policy.index < script);
    assert.match(html, /name="referrer" content="strict-origin-when-cross-origin"/);
  });
}
test('published NGO data passes safety checks', async () => {
  const records = JSON.parse(await fs.readFile(new URL('../app-source/data/ngos.json', import.meta.url), 'utf8'));
  assert.doesNotThrow(() => validateDirectorySecurity(records));
});
const record = {id: 1, lat: 33, lng: 35, sourceUrl: 'https://example.org/', coordinateSourceUrl: 'https://example.org/map'};
test('rejects unsafe directory URLs and malformed coordinates', () => {
  for (const url of ['javascript:void(0)', 'http://example.org', '//example.org', 'https://name:pass@example.org', 'https://example.org/ bad']) {
    assert.throws(() => validateDirectorySecurity([{...record, sourceUrl:url}]), /Unsafe sourceUrl/);
  }
  assert.throws(() => validateDirectorySecurity([{...record, lat:100}]), /Invalid coordinates/);
  assert.throws(() => validateDirectorySecurity([{...record, lng:'35'}]), /Invalid coordinates/);
});

test('rejects unsafe nested source links and alternate locations', () => {
  assert.throws(() => validateDirectorySecurity([{...record, locationOptions:[{lat:33,lng:35,url:'javascript:void(0)'}]}]), /Unsafe locationOptions.url/);
  assert.throws(() => validateDirectorySecurity([{...record, locationOptions:[{lat:33,lng:999,url:'https://example.org'}]}]), /Invalid coordinates/);
  for (const key of ['officeHours','hoursResearch','donationHours']) {
    assert.throws(() => validateDirectorySecurity([{...record, [key]:{sourceUrl:'data:text/html,invalid'}}]), /Unsafe/);
  }
  assert.doesNotThrow(() => validateDirectorySecurity([{...record, locationOptions:[{lat:33,lng:35,url:'https://example.org'}],donationHours:{sourceUrl:null}}]));
});
