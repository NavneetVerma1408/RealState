import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

import { environment } from '../../../environments/environment';

export interface SeoData {
  title: string;
  description?: string;
  /** Absolute or site-relative image URL used for social sharing previews. */
  image?: string;
  /** Site-relative path, e.g. /property/3-bhk-apartment-in-baner */
  path?: string;
  type?: 'website' | 'article';
  noIndex?: boolean;
}

/**
 * Sets title, meta description, canonical URL, Open Graph and Twitter tags.
 * Works during SSR so crawlers and social-share bots see the tags.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  set(data: SeoData): void {
    const fullTitle = data.title ? `${data.title} | ${environment.siteName}` : environment.siteName;
    const url = environment.siteUrl + (data.path ?? '');
    const image = data.image && !data.image.startsWith('http') ? environment.assetsUrl + data.image : data.image;

    this.title.setTitle(fullTitle);
    this.tag('name', 'description', data.description);
    this.tag('name', 'robots', data.noIndex ? 'noindex, nofollow' : 'index, follow');

    this.tag('property', 'og:site_name', environment.siteName);
    this.tag('property', 'og:title', fullTitle);
    this.tag('property', 'og:description', data.description);
    this.tag('property', 'og:type', data.type ?? 'website');
    this.tag('property', 'og:url', url);
    this.tag('property', 'og:image', image);

    this.tag('name', 'twitter:card', image ? 'summary_large_image' : 'summary');
    this.tag('name', 'twitter:title', fullTitle);
    this.tag('name', 'twitter:description', data.description);
    this.tag('name', 'twitter:image', image);

    this.setCanonical(url);
  }

  private tag(attr: 'name' | 'property', key: string, content?: string): void {
    const selector = `${attr}="${key}"`;
    if (content) this.meta.updateTag({ [attr]: key, content }, selector);
    else this.meta.removeTag(selector);
  }

  private setCanonical(url: string): void {
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', url);
  }
}
