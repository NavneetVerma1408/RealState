import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { join } from 'node:path';

import { listingPath } from './app/core/utils/listing.utils';
import { environment } from './environments/environment';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine();

/**
 * robots.txt: everything but the admin panel may be crawled; points crawlers to the sitemap.
 * Generated so the sitemap address follows `siteUrl` (Render address now, own domain later).
 */
app.get('/robots.txt', (_req, res) => {
  res
    .type('text/plain')
    .set('Cache-Control', 'public, max-age=3600')
    .send(['User-agent: *', 'Allow: /', 'Disallow: /admin', '', `Sitemap: ${environment.siteUrl}/sitemap.xml`, ''].join('\n'));
});

/**
 * sitemap.xml: every listed property plus the type / city / locality landing pages that have
 * listings (e.g. /properties/apartment/in/ghaziabad/sauryapur). Built from GET /api/sitemap and
 * cached for an hour; when the API is down the last good copy is served.
 */
interface SitemapProperty {
  slug: string;
  lastModified: string;
  categorySlug: string | null;
  parentCategorySlug: string | null;
  citySlug: string | null;
  localitySlug: string | null;
}

const SITEMAP_TTL_MS = 60 * 60 * 1000;
let sitemapCache: { xml: string; expires: number } | null = null;

async function buildSitemap(): Promise<string> {
  const response = await fetch(`${environment.apiUrl}/sitemap`, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`Sitemap API answered ${response.status}`);
  const { properties } = (await response.json()) as { properties: SitemapProperty[] };

  // Path → newest change of what it shows (yyyy-MM-dd).
  const urls = new Map<string, string | undefined>();
  const add = (path: string, lastModified?: string) => {
    const date = lastModified?.slice(0, 10);
    const known = urls.get(path);
    if (!urls.has(path) || (date && (!known || date > known))) urls.set(path, date);
  };

  const newest = properties[0]?.lastModified;
  add('/', newest);
  add('/properties', newest);
  add('/about-us');
  add('/contact-us');

  for (const p of properties) {
    add(`/property/${p.slug}`, p.lastModified);
    const types = [null, p.categorySlug, p.parentCategorySlug].filter((t, i) => i === 0 || !!t);
    for (const type of types) {
      if (type) add(listingPath(type), p.lastModified);
      if (!p.citySlug) continue;
      add(listingPath(type, p.citySlug), p.lastModified);
      if (p.localitySlug) add(listingPath(type, p.citySlug, p.localitySlug), p.lastModified);
    }
  }

  const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const entries = [...urls].map(
    ([path, date]) => `  <url><loc>${escape(environment.siteUrl + path)}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`;
}

app.get('/sitemap.xml', async (_req, res) => {
  try {
    if (!sitemapCache || sitemapCache.expires < Date.now()) {
      sitemapCache = { xml: await buildSitemap(), expires: Date.now() + SITEMAP_TTL_MS };
    }
  } catch (error) {
    console.error('sitemap.xml:', error);
    if (!sitemapCache) {
      res.status(503).set('Retry-After', '600').type('text/plain').send('Sitemap temporarily unavailable.');
      return;
    }
  }
  res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(sitemapCache!.xml);
});

/**
 * Serve static files from /browser
 */
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
