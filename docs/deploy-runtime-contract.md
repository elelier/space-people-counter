# Deploy and Runtime Contract

This document captures the current operational contract for Space People Counter before adding new features.

## Project scope

Space People Counter is a public app/demo for counting and visualizing people in space. The current app is a Next.js App Router application with interactive ISS map, mission cards, historical content, and public API fallbacks.

## Current stack

- Next.js 14 (`next` is pinned by `package.json`/`package-lock.json` as `^14.2.35`)
- React 18 + TypeScript
- Tailwind CSS
- Leaflet + React Leaflet for the ISS map
- Chart.js / React Chart.js dependencies are installed for visualizations
- Framer Motion and Lucide React for UI/animation
- Cloudflare Pages Functions for `/api/*`

## Deployment target

The repository currently contains a Cloudflare-oriented runtime contract:

- `next.config.mjs` uses `output: 'export'` and `trailingSlash: true`
- `wrangler.toml` defines `pages_build_output_dir = "out"`
- Cloudflare Pages Functions live under `functions/api/*`
- The documented and owner-confirmed production domain is `https://spacepeople.elelier.com`

The app should be treated as a static export plus Cloudflare Pages Functions project.

## Runtime APIs

The UI consumes internal `/api/*` routes. Those endpoints are expected to be served by Cloudflare Pages Functions:

- `/api/space-people` proxies/falls back around Open Notify people-in-space data
- `/api/iss-location` proxies/falls back around Where the ISS at? satellite data
- `/api/health` checks external API health

The response reliability contract for these endpoints is versioned in `docs/api-data-reliability-contract.md`. Runtime payloads should expose `source`, `isFallback`, `status`, `timestamp`, `lastSuccessfulUpdate`, `responseTime`, and `error` where applicable so fallback/simulated data is never ambiguous.

If the project is deployed to a static-only host without functions, these `/api/*` routes will not work and the client will rely on fallbacks or fail depending on the path.

## Environment variables

Current documented variables are optional and should not contain secrets:

- `NEXT_PUBLIC_APP_NAME`
- `NEXT_PUBLIC_APP_DESCRIPTION`
- `NEXT_PUBLIC_APP_URL`
- `SPACE_PEOPLE_API` (optional function override)
- `ISS_API` (optional function override)
- `NEXT_PUBLIC_GA_ID` (optional/future analytics)
- `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` (optional/future analytics)
- `NEXT_PUBLIC_CORE_DB_SIGNAL_ENABLED` (optional, defaults to disabled)
- `NEXT_PUBLIC_CORE_DB_SIGNAL_ENV` (must be `production` to allow a write)
- `NEXT_PUBLIC_CORE_DB_URL` (Core DB project URL)
- `NEXT_PUBLIC_CORE_DB_PUBLISHABLE_KEY` (public client key, never a service-role key)

The feedback form sends an anonymous `feedback` signal to the Core DB `submit_signal` RPC. Ko-fi and share clicks use `kind=share` with `data.subtype=kofi_click` or `share_click`. Signals do not include structured person/contact fields, browser identifiers, or page URLs. The feedback text is user-provided, so the form asks people to omit personal details and rejects common email/phone patterns. Feedback is limited to 500 characters. Requests time out after 2.5 seconds and failures do not interrupt the page.

The sender is off unless the feature flag, production environment marker, project URL, and publishable key are all set. Keep production credentials out of branch preview settings. Do not use a service-role key in the browser.

## QA commands

Preferred local validation sequence:

```bash
npm ci
npm run lint
npm run type-check
npm run check:api-contract
npm run build
```

For Cloudflare Pages Functions smoke testing:

```bash
npm run build
npx wrangler pages dev out --compatibility-date=2025-01-01
```

Then verify:

- `/`
- `/api/space-people`
- `/api/iss-location`
- `/api/health`

## Known risks

- Fallback astronaut data can become stale and should be treated as degraded-mode data, not authoritative truth.
- `/api/health` can report upstream down/intermittent while a direct data endpoint succeeds later; treat this as a data-source reliability issue unless smoke proves a runtime outage.
- Without persistence, `lastSuccessfulUpdate` is request-scoped and is not durable across requests.
- The map depends on Leaflet browser-only behavior, so SSR/hydration changes should be tested carefully.
- Do not modify map/charts runtime without a visual smoke test.

## Recommended next PR

After this reliability contract, the next safe PR should add a Cloudflare Pages Functions smoke harness using mocked upstream responses or local fixture URLs:

1. Exercise `/api/space-people` live and fallback shapes.
2. Exercise `/api/iss-location` live and simulated fallback shapes.
3. Exercise `/api/health` healthy/degraded/down shapes.
4. Avoid brittle tests that depend on public upstream API uptime.
