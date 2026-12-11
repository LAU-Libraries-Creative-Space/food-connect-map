# FoodConnect security operations

## Release controls
- Keep the protected main branch and require an independent reviewer. Require the pull request security check after verifying its exact check name in GitHub.
- Restrict the github-pages environment to the main branch; use an authorized reviewer if available. Keep organization administrators and deployment permissions minimal; require MFA/passkeys.
- Build jobs have no Pages write or OIDC permission; the deployment job receives only the permissions it needs. Direct actions in the Pages and security workflows use pinned commit SHAs. Review Dependabot updates, including upstream action dependencies.
- The build accepts only the reviewed public inventory, with no symlinks or unexpected files. Update that inventory whenever legitimate map assets change. The entry JS and stylesheet have generated SHA-384 integrity hashes; dynamically imported modules and the third-party analytics script are not covered by these hashes.
- The npm audit checks the declared lockfile, not the actual precompiled JS bundles. Before updating dependencies, obtain the original app source and rebuild and test the bundles. Do not treat a passing audit as a complete vulnerability scan.

## Release smoke test (before merge)
Serve a candidate Pages build from the /food-connect-map/ path over HTTPS or localhost. Test the directory, search/filter, 2D street map, 3D atlas, map workers, NGO details and external links, geolocation after consent, mobile layout, Terms and production analytics. Review browser console for CSP/SRI errors. Do not relax CSP to unsafe-inline or unsafe-eval just to silence errors; investigate the affected dependency first.

## Incident and recovery
- Keep an encrypted offline clone or approved organizational backup outside GitHub. Verify it can restore a known-good version. Do not include credentials or private exports in published backups.
- Record the last successful deployment and commit SHA. If a release is compromised, pause further deployments and restrict compromised access, preserve evidence, rotate affected credentials and revert the offending commits via a reviewed pull request. Confirm the rebuilt site and monitor for recurrence.
- Check repository audit logs, CodeQL, dependency and secret alerts, deployment history and authorized analytics access. Revoke unneeded integrations.
- Never put private NGO or visitor records or secret keys into the static site; anything served or committed to a public repo can be copied. Remove and rotate leaked credentials, not just the visible file.
- GitHub Pages does not provide project-controlled custom response headers or a user-configurable WAF for github.io. For rate limiting, bot filtering, and frame-ancestors response headers, evaluate an LAU-approved custom domain and host/proxy configuration. Cloudflare Web Analytics alone is not a WAF.

## Browser and availability checks
- The pull request browser workflow builds the production-shaped site, uses Chromium with software WebGL, checks directory search, both map mode canvases, Terms, CSP and SRI console errors, and confirms that a harmless inline script is blocked. The analytics script is stubbed; real analytics collection, geolocation permission behavior, actual tile loading and mobile behavior still need manual checks. Browser tooling is installed separately from the deployed application.
- After merge and successful deployment, the scheduled availability workflow checks the public HTTPS site hourly, including the Terms, CSP, built assets and directory. GitHub schedules are best effort and may be delayed. Configure Actions failure notifications for authorized maintainers; this is not a paging service, DDoS defense or automatic failover.
- Keep a separate off-site backup and consider an LAU-managed custom domain with a hosting provider offering security response headers and traffic controls. Do not change DNS without authorization.

## Post-deployment integrity and recovery evidence
- The release verification job and hourly availability workflow rebuild the approved checkout and compare SHA-256 hashes of the served HTML, versioned and original assets, map data and build metadata against those local trusted bytes. They use HTTPS, reject redirects, bound response sizes, and retry transient errors. They do not trust a hash supplied by the website being checked.
- A mismatch flags a failed workflow; it does not automatically take down, roll back or replace the site. A simultaneous deployment or CDN propagation can temporarily cause mismatches. Investigate failures and use the reviewed rollback procedure.
- The Pages build artifact is retained for seven days, subject to GitHub retention policy. This is a short-term recovery copy inside GitHub, not an independent backup. An encrypted off-site copy of the repository and verified recovery procedure remain necessary.
- Verification is limited to known files at the official origin. It cannot detect compromise of the trusted repository/CI itself, targeted responses to other users, unexpected additional remote files, or third-party service changes. Maintain independent monitoring and account controls.
