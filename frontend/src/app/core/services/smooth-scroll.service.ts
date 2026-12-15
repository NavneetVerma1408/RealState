import { Injectable, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import type Lenis from 'lenis';
import { Subscription, filter } from 'rxjs';

/**
 * Smooth (eased) wheel / trackpad scrolling for the public website, using Lenis.
 * Scrolling stays native underneath, so sticky elements, IntersectionObserver-based reveals
 * and keyboard scrolling keep working. Honours "prefers-reduced-motion" (Lenis default).
 *
 * Call enable() from the browser only (e.g. in afterNextRender); Lenis is loaded lazily,
 * so it never runs during server-side rendering and stays out of the main bundle.
 */
@Injectable({ providedIn: 'root' })
export class SmoothScroll {
  private readonly router = inject(Router);

  private lenis: Lenis | null = null;
  private wanted = false;
  private navigation?: Subscription;

  async enable(): Promise<void> {
    this.wanted = true;
    if (this.lenis) return;

    const { default: LenisClass } = await import('lenis');
    if (!this.wanted || this.lenis) return; // disabled (or enabled twice) while loading

    this.lenis = new LenisClass({
      autoRaf: true,
      lerp: 0.7, // lower = smoother / longer glide
      wheelMultiplier: 1,
      allowNestedScroll: true, // dropdown lists, horizontal chip rows etc. scroll natively
      stopInertiaOnNavigate: true,
      anchors: { offset: -80 }, // in-page #links land below the sticky header
    });

    // New page: start at the top straight away (also cancels any glide still running).
    // Links with a #fragment are left to the router's anchor scrolling.
    this.navigation = this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => {
        if (!this.router.parseUrl(e.urlAfterRedirects).fragment) {
          this.lenis?.scrollTo(0, { immediate: true, force: true });
        }
      });
  }

  disable(): void {
    this.wanted = false;
    this.navigation?.unsubscribe();
    this.lenis?.destroy();
    this.lenis = null;
  }

  /** Pause while a full-screen overlay (e.g. the photo viewer) is open. */
  stop(): void {
    this.lenis?.stop();
  }

  start(): void {
    this.lenis?.start();
  }
}
