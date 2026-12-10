# Visitor tracking

## GitHub Pages

The FoodConnect site is a public static website. It no longer displays a visitor total, publishes count snapshots or sends new visits to the previous public counter.

Admin-only visitor statistics require an authenticated analytics dashboard. The public site can send anonymous analytics events to such a service. Keep its reporting endpoints and credentials behind the admin sign-in.

## Local preview

The legacy Node.js visitor API and its local store are separate from the published GitHub Pages site. Do not use the legacy API to publish a dashboard.
