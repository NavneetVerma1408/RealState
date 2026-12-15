import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // Admin panel is private and needs the browser (JWT in storage): render on the client only.
  { path: 'admin', renderMode: RenderMode.Client },
  { path: 'admin/**', renderMode: RenderMode.Client },

  // Static content pages can be prerendered at build time.
  { path: 'about-us', renderMode: RenderMode.Prerender },

  // Everything else (home, listings, property details) is server-rendered per request
  // so search engines and social-share crawlers get full HTML + meta tags.
  { path: '**', renderMode: RenderMode.Server },
];
