import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { HomeStats } from '../../../core/models/home.models';
import { PublicApi } from '../../../core/services/public-api.service';
import { SeoService } from '../../../core/services/seo.service';
import { SiteService } from '../../../core/services/site.service';
import { whatsappLink } from '../../../core/utils/share.utils';
import { RevealDirective } from '../../../shared/directives/reveal.directive';
import { MediaUrlPipe } from '../../../shared/pipes/media-url.pipe';

interface Highlight {
  title: string;
  text: string;
}

/** Icon paths (Heroicons outline) cycled through the "Why choose us" cards. */
const HIGHLIGHT_ICONS = [
  'M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z',
  'M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z',
  'M12 6v12m-3-2.818.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  'M18 18.72a9.094 9.094 0 0 0 3.741-.479 3 3 0 0 0-4.682-2.72m.94 3.198.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0 1 12 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 0 1 6 18.719m12 0a5.971 5.971 0 0 0-.941-3.197m0 0A5.995 5.995 0 0 0 12 12.75a5.995 5.995 0 0 0-5.058 2.772m0 0a3 3 0 0 0-4.681 2.72 8.986 8.986 0 0 0 3.74.477m.94-3.197a5.971 5.971 0 0 0-.94 3.197M15 6.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm6 3a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Zm-13.5 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z',
  'M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z',
  'M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm3 0h.008v.008H18V10.5Zm-12 0h.008v.008H6V10.5Z',
];

/**
 * About Us: every text and the photo come from Website Settings (About Us page group);
 * the figures are live (GET /api/stats). Sections without content are hidden.
 */
@Component({
  selector: 'app-about',
  imports: [RouterLink, RevealDirective, MediaUrlPipe],
  template: `
    <!-- Header -->
    <section class="border-b border-slate-200 bg-gradient-to-b from-brand-50/60 to-white">
      <div class="container-page py-10 sm:py-14">
        <nav class="flex items-center gap-1.5 text-sm text-slate-500" aria-label="Breadcrumb">
          <a routerLink="/" class="hover:text-brand-700">Home</a>
          <span aria-hidden="true">/</span>
          <span class="font-medium text-slate-700" aria-current="page">About Us</span>
        </nav>
        <h1 appReveal class="mt-3 font-display text-3xl font-bold text-slate-900 sm:text-5xl">{{ text('AboutTitle', 'About us') }}</h1>
        @if (text('AboutSubtitle'); as intro) {
          <p appReveal [revealDelay]="0.08" class="mt-4 max-w-3xl text-lg text-slate-600">{{ intro }}</p>
        }
      </div>
    </section>

    <!-- Story + photo -->
    @if (story().length || image()) {
      <section class="container-page py-14 sm:py-20">
        <div class="grid items-center gap-10 lg:gap-16" [class]="image() && story().length ? 'lg:grid-cols-2' : ''">
          @if (story().length) {
            <div appReveal>
              <p class="text-sm font-semibold tracking-wider text-brand-600 uppercase">Our story</p>
              <h2 class="mt-2 font-display text-2xl font-bold text-slate-900 sm:text-3xl">Who we are</h2>
              <div class="mt-5 space-y-4 text-base leading-relaxed text-slate-600">
                @for (p of story(); track $index) {
                  <p class="whitespace-pre-line">{{ p }}</p>
                }
              </div>
            </div>
          }
          @if (image(); as img) {
            <div appReveal [revealDelay]="0.1">
              <img [src]="img | mediaUrl" [alt]="site.siteName()" class="h-auto w-full rounded-2xl shadow-lg" fetchpriority="high" />
            </div>
          }
        </div>
      </section>
    }

    <!-- Figures -->
    @if (figures().length) {
      <section class="bg-brand-900 text-white">
        <dl class="container-page grid grid-cols-2 gap-8 py-12 sm:py-14" [class]="figuresGridClass()">
          @for (f of figures(); track f.label; let i = $index) {
            <div appReveal [revealDelay]="i * 0.06" class="text-center">
              <dd class="font-display text-4xl font-bold sm:text-5xl">{{ f.value }}</dd>
              <dt class="mt-2 text-sm text-brand-100">{{ f.label }}</dt>
            </div>
          }
        </dl>
      </section>
    }

    <!-- Mission & vision -->
    @if (text('AboutMission') || text('AboutVision')) {
      <section class="container-page py-14 sm:py-20">
        <div class="grid gap-6" [class]="text('AboutMission') && text('AboutVision') ? 'md:grid-cols-2' : ''">
          @if (text('AboutMission'); as mission) {
            <article appReveal class="card h-full p-8">
              <span class="grid size-12 place-items-center rounded-xl bg-brand-50 text-brand-700" aria-hidden="true">
                <svg class="size-6" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15.59 14.37a6 6 0 0 1-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 0 0 6.16-12.12A14.98 14.98 0 0 0 9.631 8.41m5.96 5.96a14.926 14.926 0 0 1-5.841 2.58m-.119-8.54a6 6 0 0 0-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 0 0-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 0 1-2.448-2.448 14.9 14.9 0 0 1 .06-.312m-2.24 2.39a4.493 4.493 0 0 0-1.757 4.306 4.493 4.493 0 0 0 4.306-1.758M16.5 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z" /></svg>
              </span>
              <h2 class="mt-5 font-display text-2xl font-bold text-slate-900">Our mission</h2>
              <p class="mt-3 leading-relaxed whitespace-pre-line text-slate-600">{{ mission }}</p>
            </article>
          }
          @if (text('AboutVision'); as vision) {
            <article appReveal [revealDelay]="0.08" class="card h-full p-8">
              <span class="grid size-12 place-items-center rounded-xl bg-accent-400/15 text-accent-600" aria-hidden="true">
                <svg class="size-6" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" /><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>
              </span>
              <h2 class="mt-5 font-display text-2xl font-bold text-slate-900">Our vision</h2>
              <p class="mt-3 leading-relaxed whitespace-pre-line text-slate-600">{{ vision }}</p>
            </article>
          }
        </div>
      </section>
    }

    <!-- Why choose us -->
    @if (highlights().length) {
      <section class="bg-slate-50 py-14 sm:py-20">
        <div class="container-page">
          <div appReveal class="max-w-2xl">
            <p class="text-sm font-semibold tracking-wider text-brand-600 uppercase">Why choose us</p>
            <h2 class="mt-2 font-display text-2xl font-bold text-slate-900 sm:text-3xl">What makes {{ site.siteName() }} different</h2>
          </div>
          <div class="mt-10 grid gap-6 sm:grid-cols-2" [class]="highlights().length % 4 === 0 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'">
            @for (h of highlights(); track $index; let i = $index) {
              <article appReveal [revealDelay]="(i % 4) * 0.06" class="card h-full p-6 transition hover:-translate-y-1 hover:shadow-md">
                <span class="grid size-11 place-items-center rounded-xl bg-brand-600 text-white" aria-hidden="true">
                  <svg class="size-6" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" [attr.d]="icon(i)" /></svg>
                </span>
                <h3 class="mt-4 font-semibold text-slate-900">{{ h.title }}</h3>
                @if (h.text) {
                  <p class="mt-2 text-sm leading-relaxed text-slate-600">{{ h.text }}</p>
                }
              </article>
            }
          </div>
        </div>
      </section>
    }

    <!-- Call to action -->
    <section class="container-page py-14 sm:py-20">
      <div appReveal class="flex flex-col items-start justify-between gap-6 rounded-2xl bg-brand-800 p-8 text-white sm:p-10 lg:flex-row lg:items-center">
        <div class="max-w-2xl">
          <h2 class="font-display text-2xl font-bold sm:text-3xl">{{ text('CtaTitle', 'Looking for the right property?') }}</h2>
          @if (text('CtaSubtitle'); as sub) {
            <p class="mt-2 text-brand-100">{{ sub }}</p>
          }
        </div>
        <div class="flex flex-wrap gap-3">
          <a routerLink="/properties" class="btn bg-white text-brand-800 hover:bg-brand-50">Browse properties</a>
          @if (whatsappHref(); as href) {
            <a [href]="href" target="_blank" rel="noopener" class="btn bg-whatsapp text-white hover:brightness-95">Chat on WhatsApp</a>
          }
          <a routerLink="/contact-us" class="btn border border-white/40 text-white hover:bg-white/10">Contact us</a>
        </div>
      </div>
    </section>
  `,
})
export class About {
  protected readonly site = inject(SiteService);
  private readonly api = inject(PublicApi);
  private readonly seo = inject(SeoService);

  private readonly stats = signal<HomeStats | null>(null);

  /** Setting value, or the fallback when empty. */
  protected text(key: string, fallback = ''): string {
    return this.site.setting(key).trim() || fallback;
  }

  /** "Our story": paragraphs separated by empty lines. */
  protected readonly story = computed(() =>
    this.text('AboutUsContent')
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean),
  );

  protected readonly image = computed(() => this.text('AboutImageUrl') || null);

  /** "Title | description" per line. */
  protected readonly highlights = computed<Highlight[]>(() =>
    this.text('AboutHighlights')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [title, ...rest] = line.split('|');
        return { title: title.trim(), text: rest.join('|').trim() };
      })
      .filter((h) => h.title),
  );

  protected readonly figures = computed(() => {
    const s = this.stats();
    const number = new Intl.NumberFormat('en-IN');
    const figures: { label: string; value: string }[] = [];
    const experience = this.text('AboutExperience');
    if (experience) figures.push({ label: 'Years of experience', value: experience });
    if (s?.listedProperties) figures.push({ label: 'Properties for sale', value: number.format(s.listedProperties) });
    if (s?.soldProperties) figures.push({ label: 'Properties sold', value: number.format(s.soldProperties) });
    if (s?.cities) figures.push({ label: s.cities === 1 ? 'City' : 'Cities', value: String(s.cities) });
    if (s?.localities) figures.push({ label: 'Localities', value: String(s.localities) });
    return figures.slice(0, 4);
  });

  protected readonly figuresGridClass = computed(() => {
    const n = this.figures().length;
    return n >= 4 ? 'lg:grid-cols-4' : n === 3 ? 'sm:grid-cols-3' : '';
  });

  protected readonly whatsappHref = computed(() => {
    const number = this.text('WhatsAppNumber');
    return number ? whatsappLink('Hi, I would like to know more about your properties.', number) : null;
  });

  constructor() {
    this.api.getStats().subscribe({ next: (s) => this.stats.set(s), error: () => this.stats.set(null) });

    // SEO once the settings are known (they load with the layout, also during server rendering).
    effect(() => {
      const intro = this.text('AboutSubtitle');
      const story = this.story()[0] ?? '';
      const description = (intro || story || `Learn about ${this.site.siteName()} and how we help you buy the right property.`).replace(/\s+/g, ' ');
      this.seo.set({
        title: this.text('AboutTitle', 'About us') === 'About us' ? 'About Us' : this.text('AboutTitle'),
        description: description.length > 160 ? description.slice(0, 157).trimEnd() + '…' : description,
        image: this.image() ?? undefined,
        path: '/about-us',
        pageType: 'AboutPage',
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'About Us', path: '/about-us' },
        ],
      });
    });
  }

  protected icon(index: number): string {
    return HIGHLIGHT_ICONS[index % HIGHLIGHT_ICONS.length];
  }
}
