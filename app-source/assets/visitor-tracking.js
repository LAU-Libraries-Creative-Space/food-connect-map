// Shared aggregate counts; no NGO searches, contact details or visitor IDs are sent.
const ABACUS = 'https://abacus.jasoncameron.dev';
const ABACUS_ALTERNATE = 'https://abacus.jsn.cam';

function validSnapshot(snapshot) {
  return Number.isSafeInteger(snapshot?.count) && snapshot.count >= 0 &&
    Number.isSafeInteger(snapshot.savedAt) && snapshot.savedAt > 0;
}

export function createVisitorTracker({
  provider = 'server',
  namespace,
  key,
  storage,
  locks,
  snapshot,
  fetchImpl = globalThis.fetch,
  timeoutMs = 15000
} = {}) {
  const marker = `laura:counted-browser:${namespace}:${key}`;
  const snapshotKey = `laura:visitor-snapshot:${provider}:${namespace}:${key}`;
  const external = provider === 'abacus';
  if (external && (!/^[A-Za-z0-9._-]+$/.test(namespace || '') || !/^[A-Za-z0-9._-]+$/.test(key || ''))) {
    throw Error('Invalid counter configuration');
  }
  let latest = validSnapshot(snapshot) ? snapshot : null;
  try {
    const cached = JSON.parse(storage?.getItem(snapshotKey) ?? 'null');
    if (validSnapshot(cached) && (!latest || cached.savedAt >= latest.savedAt)) latest = cached;
  } catch {
    // Private browsing and storage quotas may disable the on-device fallback.
  }

  let visitPromise;
  function remember(count) {
    latest = { count, savedAt: Date.now() };
    try { storage?.setItem(snapshotKey, JSON.stringify(latest)); } catch {}
    return count;
  }

  async function request(action, host = ABACUS) {
    const url = external ? `${host}/${action}/${namespace}/${key}` : '/api/visitors';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(url, {
        method: external || action === 'get' ? 'GET' : 'POST',
        credentials: external ? 'omit' : 'same-origin',
        referrerPolicy: 'no-referrer',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
        signal: controller.signal
      });
      const data = await response.json();
      const missing = external && action === 'get' && response.status === 404 && data?.error === 'Key not found';
      if (!response.ok && !missing) throw Error('Visitor count is unavailable');
      const value = missing ? 0 : external ? data?.value : data?.visitors;
      const count = typeof value === 'number' ? value :
        typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : NaN;
      if (!Number.isSafeInteger(count) || count < 0) throw Error('Invalid visitor count');
      return count;
    } finally {
      clearTimeout(timeout);
    }
  }

  async function read() {
    if (!external) {
      try {
        return remember(await request('get'));
      } catch {
        return remember(await request('get'));
      }
    }

    let startAlternate;
    const alternate = new Promise((resolve, reject) => {
      let started = false;
      startAlternate = () => {
        if (started) return;
        started = true;
        request('get', ABACUS_ALTERNATE).then(resolve, reject);
      };
    });
    const timer = setTimeout(startAlternate, 1200);
    try {
      const primary = request('get').catch(error => {
        startAlternate();
        throw error;
      });
      return remember(await Promise.any([primary, alternate]));
    } finally {
      clearTimeout(timer);
    }
  }

  async function recordBrowser() {
    if (!external) return remember(await request('hit'));
    // Without durable storage the browser can display the count without recording a duplicate.
    try {
      if (!storage || storage.getItem(marker) !== null) return read();
      storage.setItem(marker, 'pending');
    } catch {
      return read();
    }
    // An uncertain hit may already have reached the service. Recover with reads only.
    const count = remember(await request('hit'));
    try { storage.setItem(marker, '1'); } catch {}
    return count;
  }

  return {
    read,
    lastKnown: () => latest?.count ?? null,
    visit() {
      return visitPromise ??= (locks?.request ? locks.request(marker, recordBrowser) : recordBrowser());
    }
  };
}

let browserTracker;
function getBrowserTracker() {
  if (!browserTracker) {
    let storage;
    try { storage = globalThis.localStorage; } catch {}
    const meta = name => globalThis.document?.querySelector(`meta[name="${name}"]`)?.content;
    const [count, savedAt] = (meta('laura-visitor-snapshot') ?? '').split(':').map(Number);
    browserTracker = createVisitorTracker({
      provider: meta('laura-visitor-counter') || 'server',
      namespace: meta('laura-visitor-namespace'),
      key: meta('laura-visitor-key'),
      snapshot: { count, savedAt },
      storage,
      locks: globalThis.navigator?.locks
    });
  }
  return browserTracker;
}

export function getLastVisitorCount() {
  return getBrowserTracker().lastKnown();
}

export function loadVisitorCount({ refreshOnly = false } = {}) {
  const tracker = getBrowserTracker();
  return refreshOnly ? tracker.read() : tracker.visit();
}
