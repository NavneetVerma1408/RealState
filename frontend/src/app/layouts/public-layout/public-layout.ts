import { NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { SiteService } from '../../core/services/site.service';
import { SmoothScroll } from '../../core/services/smooth-scroll.service';
import { WhatsappButton } from '../../shared/components/whatsapp-button/whatsapp-button';
import { MediaUrlPipe } from '../../shared/pipes/media-url.pipe';

interface NavItem {
  label: string;
  path: string;
  exact: boolean;
}

@Component({
  selector: 'app-public-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NgTemplateOutlet, WhatsappButton, MediaUrlPipe],
  templateUrl: './public-layout.html',
})
export class PublicLayout {
  protected readonly site = inject(SiteService);
  protected readonly year = new Date().getFullYear();
  protected readonly menuOpen = signal(false);

  /**
   * Menu: lead links, one link per top-level category, trail links. Kept as three lists
   * (rendered by separate loops) so categories always land between them, even when they
   * arrive after the first render.
   */
  protected readonly navLead: NavItem[] = [
    { label: 'Home', path: '/', exact: true },
    { label: 'Properties', path: '/properties', exact: true },
  ];
  protected readonly navCategories = computed<NavItem[]>(() =>
    this.site.categories().map((c) => ({ label: c.name, path: `/properties/${c.slug}`, exact: false })),
  );
  protected readonly navTrail: NavItem[] = [
    { label: 'About Us', path: '/about-us', exact: true },
    { label: 'Contact Us', path: '/contact-us', exact: true },
  ];

  /** Footer list: sub-categories, plus top-level categories that have none. */
  protected readonly footerCategories = computed(() =>
    this.site.categories().flatMap((c) => (c.children.length ? c.children : [c])),
  );

  protected readonly contact = computed(() => {
    const s = this.site.settings();
    const phone = s['Phone'] || '';
    return {
      phone,
      phoneHref: phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : '',
      email: s['Email'] || '',
      address: s['Address'] || '',
      whatsapp: s['WhatsAppNumber'] || '',
    };
  });

  protected readonly socials = computed(() => {
    const s = this.site.settings();
    return [
      { label: 'Facebook', url: s['FacebookUrl'] },
      { label: 'Instagram', url: s['InstagramUrl'] },
      { label: 'YouTube', url: s['YoutubeUrl'] },
      { label: 'LinkedIn', url: s['LinkedInUrl'] },
    ].filter((x) => !!x.url);
  });

  constructor() {
    this.site.load();

    // Smooth scrolling on the public site only (browser only; the admin panel keeps native scrolling).
    const smoothScroll = inject(SmoothScroll);
    afterNextRender(() => smoothScroll.enable());
    inject(DestroyRef).onDestroy(() => smoothScroll.disable());
  }
}
