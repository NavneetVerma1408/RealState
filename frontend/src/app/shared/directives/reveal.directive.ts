import { DestroyRef, Directive, ElementRef, afterNextRender, inject, input } from '@angular/core';
import { animate, inView } from 'motion';

/**
 * Scroll-reveal animation powered by Motion (the framework-agnostic engine behind Framer Motion).
 * SSR-safe: only runs in the browser after the first render.
 *
 * Usage: <div appReveal [revealDelay]="0.1"></div>
 */
@Directive({ selector: '[appReveal]' })
export class RevealDirective {
  readonly revealDelay = input(0);
  readonly revealY = input(24);

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      el.style.opacity = '0';
      const stop = inView(
        el,
        () => {
          animate(
            el,
            { opacity: [0, 1], y: [this.revealY(), 0] },
            { duration: 0.6, delay: this.revealDelay(), ease: [0.22, 1, 0.36, 1] },
          );
          stop(); // animate once
        },
        { amount: 0.15 },
      );
      destroyRef.onDestroy(stop);
    });
  }
}
