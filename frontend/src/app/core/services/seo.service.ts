import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

import { environment } from '../../../environments/environment';
import { SiteSettings } from '../models/home.models';
import { siteSchema } from '../utils/structured-data';

export interface SeoData {
  title: string;
  description?: string;
  /** Absolute or site-relative image URL used for social sharing previews. */
  image?: string;
  /** Site-relative path (query string allowed), e.g. /property/3-bhk-apartment-in-baner */
  path?: string;
  type?: 'website' | 'article';
  /** Use the title as-is instead of appending " | Site name". */
  exactTitle?: boolean;
  noIndex?: boolean;
  /** Page-level structured data (JSON-LD), e.g. the listing and its breadcrumbs. */
  jsonLd?: Record<string, unknown>;
}

/**
 * Sets title, meta description, robots, canonical URL, Open Graph / Twitter tags and JSON-LD.
 * Works during SSR so crawlers and social-share bots see everything in the first HTML response.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  /** Site name from Website Settings (falls back to the environment until loaded). */
  private siteName = environment.siteName;
  private current: SeoData | null = null;

  /**
   * Website-wide tags from Website Settings: site name (used in titles), search engine
   * verification tags and the business's structured data.
   */
  setSite(settings: SiteSettings): void {
    const name = settings['SiteName'] || environment.siteName;
    this.tag('name', 'google-site-verification', verificationCode(settings['GoogleSiteVerification']));
    this.tag('name', 'msvalidate.01', verificationCode(settings['BingSiteVerification']));
    this.jsonLd('ld-site', siteSchema(settings, name));
    if (name !== this.siteName) {
      this.siteName = name;
      if (this.current) this.set(this.current);
    }
  }

  set(data: SeoData): void {
    this.current = data;
    const siteName = this.siteName;
    let fullTitle = siteName;
    if (data.title) fullTitle = data.exactTitle ? data.title : `${data.title} | ${siteName}`;
    const url = environment.siteUrl + (data.path ?? '');
    const image = data.image && !data.image.startsWith('http') ? environment.assetsUrl + data.image : data.image;

    this.title.setTitle(fullTitle);
    this.tag('name', 'description', data.description);
    // "follow" even on noindex pages, so links on them (e.g. to properties) are still crawled.
    this.tag('name', 'robots', data.noIndex ? 'noindex, follow' : 'index, follow, max-image-preview:large');

    this.tag('property', 'og:site_name', siteName);
    this.tag('property', 'og:title', fullTitle);
    this.tag('property', 'og:description', data.description);
    this.tag('property', 'og:type', data.type ?? 'website');
    this.tag('property', 'og:url', url);
    this.tag('property', 'og:image', image);
    this.tag('property', 'og:locale', 'en_IN');

    this.tag('name', 'twitter:card', image ? 'summary_large_image' : 'summary');
    this.tag('name', 'twitter:title', fullTitle);
    this.tag('name', 'twitter:description', data.description);
    this.tag('name', 'twitter:image', image);

    this.setCanonical(data.noIndex ? null : url);
    this.jsonLd('ld-page', data.noIndex ? null : data.jsonLd);
  }

  private tag(attr: 'name' | 'property', key: string, content?: string): void {
    const selector = `${attr}="${key}"`;
    if (content) this.meta.updateTag({ [attr]: key, content }, selector);
    else this.meta.removeTag(selector);
  }

  private setCanonical(url: string | null): void {
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!url) {
      link?.remove();
      return;
    }
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', url);
  }

  /** Writes (or removes, when data is empty) a <script type="application/ld+json"> in <head>. */
  private jsonLd(id: string, data: Record<string, unknown> | null | undefined): void {
    let script = this.document.head.querySelector<HTMLScriptElement>(`script#${id}`);
    if (!data) {
      script?.remove();
      return;
    }
    if (!script) {
      script = this.document.createElement('script');
      script.setAttribute('type', 'application/ld+json');
      script.id = id;
      this.document.head.appendChild(script);
    }
    // "<" escaped so text from the admin panel can never close the script tag.
    script.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
  }
}

/** Accepts the bare code or the whole <meta … content="…"> tag pasted from Search Console / Bing. */
function verificationCode(value: string | undefined): string | undefined {
  const v = value?.trim();
  if (!v) return undefined;
  return v.match(/content\s*=\s*["']([^"']+)["']/i)?.[1] ?? v;
}
