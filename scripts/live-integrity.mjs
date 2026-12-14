import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
export const LIVE_BASE = 'https://lau-libraries-creative-space.github.io/food-connect-map/';
export function fileDigest(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}
export async function verifyLiveFile(relative, expected, {fetchImpl=fetch}={}) {
  assert.match(relative,/^(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*$/);
  assert.ok(!relative.split('/').some(part=>part==='.'||part==='..'));
  const base = new URL(LIVE_BASE);
  const url = new URL(relative === 'index.html' ? '' : relative, base);
  assert.equal(url.origin,base.origin);
  assert.ok(url.pathname.startsWith(base.pathname));
  // The expected bytes come from the reviewed checkout, never from remote metadata.
  url.searchParams.set('fc_verify',fileDigest(expected).slice(0,16));
  const response=await fetchImpl(url,{redirect:'error',signal:AbortSignal.timeout(20000),cache:'no-store'});
  assert.equal(response.status,200,'Unexpected HTTP status for '+relative);
  const type=response.headers.get('content-type')||'';
  if (relative.endsWith('.html')) assert.match(type,/text\/html/i,'Invalid HTML content type');
  if (relative.endsWith('.js')) assert.match(type,/javascript/i,'Invalid JS content type');
  if (relative.endsWith('.css')) assert.match(type,/text\/css/i,'Invalid CSS content type');
  if (!response.body) throw Error('Missing response body for '+relative);
  const hash=createHash('sha256');
  let received=0;
  // Bound the response to its expected decoded size.
  for await (const chunk of response.body) {
    received+=chunk.byteLength;
    if (received>expected.byteLength) throw Error('Unexpected response size for '+relative);
    hash.update(chunk);
  }
  assert.equal(received,expected.byteLength,'Unexpected response size for '+relative);
  assert.equal(hash.digest('hex'),fileDigest(expected),'Published content mismatch for '+relative);
}
