# EarthForward

Run npm ci and npm run dev with Node 22.12+ or 24. For Cloudflare Pages connect the project repository, select main, build with npm run build and publish dist. No secrets or database are required. For direct upload use the contents of dist.

Edit data.js for climate guides and blog entries. Photo IDs match the zero-based line numbers in public/credits.txt. Satellite comparison from NASA Earth Observatory, World of Change, Aral Sea. External references require internet access.

## Admin dashboard

Open /admin or use Admin in the footer. Explore demo uses the starter data in memory and never writes to production.

### Cloudflare Pages setup

1. In Storage & databases create a D1 database named earthforward-content. Under Workers & Pages → earthforward (Pages) → Settings → Bindings, add the production D1 binding named `DB`. Opening the website initializes both site and images tables automatically.
2. The browser resizes and compresses uploads to WebP (up to 1 MB each). Images are stored as D1 BLOBs and are public by URL even for drafts. Removing a gallery item keeps the image for other pages. Monitor database usage, including unused uploads. No R2 subscription is needed. An existing MEDIA binding is only used to read older files.
3. Under Settings → Variables and Secrets add an encrypted production secret named `ADMIN_KEY`. Generate a random 64-character key with a password manager or openssl rand -hex 32. Save the value in your password manager. Never commit it or prefix it with VITE_. Use the value to sign in at /admin. It stays in memory until reload or sign-out. Rotate by replacing the secret and redeploying. Use separate test resources for preview branches.
4. Redeploy the latest main commit after binding changes. Keep npm run build:pages and dist. Verify sign-in, upload, draft visibility and publication in a private window. Start with a single editor. Concurrent saves from stale sessions are rejected. Site content is stored as one versioned document, so keep total text under 1.5 MB. Public pages use bundled starter content if the API is unavailable.
5. Optional identity login on an Access-enabled hostname. Configure a Cloudflare Access self-hosted application covering /admin, /api/admin and /api/upload with one audience and an allow policy restricted to your administrator email. Leave /api/content and /api/media public. Set ACCESS_TEAM (team slug only), ACCESS_AUD (application audience) and ADMIN_EMAIL in production. Remove ADMIN_KEY and redeploy. The function verifies signed Access tokens against the team certificates. Use the secret option on pages.dev when path-specific Access policies are unavailable.

### Local development

Use npm run build:pages then npx wrangler pages dev dist --d1 DB --compatibility-date 2025-09-01 with a local ADMIN_KEY in .dev.vars. Plain Vite does not serve Pages Functions.

## Blog analytics

Open Admin → Analytics or use View blog analytics on Overview. Refresh retrieves the latest totals. Each public article opening counts once after five consecutive visible seconds. Hiding the page resets the timer. Reloading or returning to an article starts a new opening. These are client-reported views, not unique visitors or fraud-proof measurements.

The existing DB binding initializes blog_views automatically. It stores a daily UTC count per stable post ID without visitor identifiers. The dashboard lists current articles, including drafts with historical counts. Deleted articles no longer appear. Totals start at deployment. The demo never reads live analytics.
