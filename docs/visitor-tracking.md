# Visitor tracking

The GitHub Pages app shows a **shared estimate of browser visitors** using the public [Abacus counting service](https://github.com/JasonLovesDoggo/abacus). The HTTPS addresses `https://abacus.jasoncameron.dev` and `https://abacus.jsn.cam` serve the same count.

## Counting behaviour

- The Pages build adds the counter configuration to the HTML. Its namespace is `lau-libraries-creative-space`, and its key is `laura-map-visitors-20261105`.
- A first visit increments the shared counter and stores a marker in that browser. Ordinary reloads and later visits from that browser only read the count.
- The “Refresh count” button performs a read-only request. It never records an additional visit.
- Web Locks coordinate simultaneous tabs where available. A shared pending marker avoids retrying an uncertain increment after a lost response.
- If browser storage is blocked, the app reads the total without incrementing it.
- If a read fails or is slow, the app tries the second service address and uses the first valid response. During an outage, the card labels the last verified count from this browser or the Pages build. A new build can reuse the preceding deployment’s verified snapshot if the service is down.
- The card retries failed updates in the background and when the browser reconnects. Refreshes, retries after an uncertain increment, and build-time snapshots all read without incrementing.
- The Windows/server version retains its separate HTTP-only-cookie visitor API. Its local count is not combined with the public Pages count.

## Privacy and accuracy

The app sends only the public counter namespace and key to Abacus. It does not send names, emails, NGO selections, searches, location coordinates, donation data or persistent visitor IDs. Requests omit cookies and referrer information. As with any HTTPS service, the provider receives connection metadata such as the requesting IP address; its service policies apply.

The marker remains in the visitor's browser. Clearing browser data, using private browsing or another browser/device can count again. Blocked storage can undercount. This public aggregate counter can also receive automated or unrelated requests, so the displayed number is an estimate, not an audited measure of unique people. The external service has no institutional availability guarantee; its current implementation expires inactive keys after approximately six months, while normal reads/hits refresh their lifetime.

An institution-managed analytics backend can replace this service later without changing the NGO directory. Do not put backend credentials in GitHub Pages assets.

## Verification

The client tests cover first visits, concurrent tabs, read-only refreshes, reloads, blocked storage, timeouts, fallback reads, snapshots and the separate server API. Live integration tests use read-only production requests or an isolated test counter.

References: [Abacus API routes](https://github.com/JasonLovesDoggo/abacus/blob/main/main.go), [counter implementation](https://github.com/JasonLovesDoggo/abacus/blob/main/routes.go).
