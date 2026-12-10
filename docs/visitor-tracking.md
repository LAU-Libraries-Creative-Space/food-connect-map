# Visitor tracking

## GitHub Pages

The production FoodConnect map and Terms page send visitor events to Cloudflare Web Analytics. The signed-in site administrator can view Visits and Page Views in the [Cloudflare Web Analytics dashboard](https://dash.cloudflare.com/?to=/:account/web-analytics) for `lau-libraries-creative-space.github.io`. Cloudflare reporting starts with the new installation.

The Pages build adds the public analytics script when publishing `main` from the official repository. Local builds and forks skip it. The site token identifies the analytics property for event collection. Access to the reports requires a Cloudflare account with permission to view Web Analytics.

## Local preview

The legacy Node.js visitor API and its local store are separate from the published GitHub Pages site. Do not use the legacy API to publish a dashboard.
