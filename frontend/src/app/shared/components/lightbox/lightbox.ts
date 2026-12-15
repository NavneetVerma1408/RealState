import { DOCUMENT, Component, ElementRef, afterNextRender, inject, input, linkedSignal, output, viewChild } from '@angular/core';

import { SmoothScroll } from '../../../core/services/smooth-scroll.service';

import { MediaUrlPipe } from '../../pipes/media-url.pipe';

export interface LightboxImage {
  url: string;
  caption?: string | null;
}

/**
 * Full-screen photo viewer. Render it with @if and close it from the parent:
 *   @if (viewerIndex() !== null) { <app-lightbox [images]="photos" [start]="viewerIndex()!" (closed)="viewerIndex.set(null)" /> }
 * Keyboard: ← → to move, Esc to close.
 */
@Component({
  selector: 'app-lightbox',
  imports: [MediaUrlPipe],
  host: {
    '(document:keydown.escape)': 'closed.emit()',
    '(document:keydown.arrowleft)': 'move(-1)',
    '(document:keydown.arrowright)': 'move(1)',
  },
  template: `
    @let image = images()[index()];
    <div #dialog class="fixed inset-0 z-50 flex flex-col bg-slate-950/95 text-white" role="dialog" aria-modal="true" aria-label="Photo viewer" tabindex="-1">
      <div class="flex items-center justify-between px-4 py-3 sm:px-6">
        <span class="text-sm text-white/70">{{ index() + 1 }} / {{ images().length }}</span>
        <button type="button" class="rounded-full p-2 text-white/80 transition hover:bg-white/10 hover:text-white" aria-label="Close" (click)="closed.emit()">
          <svg class="size-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" d="M6 18 18 6M6 6l12 12" /></svg>
        </button>
      </div>

      <div class="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-20" (click)="closed.emit()">
        <img
          [src]="image.url | mediaUrl"
          [alt]="image.caption || 'Photo ' + (index() + 1)"
          class="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
          (click)="$event.stopPropagation()"
        />
        @if (images().length > 1) {
          <button type="button" class="nav-btn left-2 sm:left-6" aria-label="Previous photo" (click)="$event.stopPropagation(); move(-1)">
            <svg class="size-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" /></svg>
          </button>
          <button type="button" class="nav-btn right-2 sm:right-6" aria-label="Next photo" (click)="$event.stopPropagation(); move(1)">
            <svg class="size-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" /></svg>
          </button>
        }
      </div>

      <p class="min-h-10 px-6 pt-3 text-center text-sm text-white/80">{{ image.caption }}</p>

      @if (images().length > 1) {
        <div class="flex justify-center gap-2 overflow-x-auto px-4 pb-4">
          @for (img of images(); track $index) {
            <button
              type="button"
              class="h-14 w-20 shrink-0 overflow-hidden rounded-md ring-2 transition"
              [class]="$index === index() ? 'opacity-100 ring-white' : 'opacity-50 ring-transparent hover:opacity-80'"
              [attr.aria-label]="'Show photo ' + ($index + 1)"
              [attr.aria-current]="$index === index() || null"
              (click)="index.set($index)"
            >
              <img [src]="img.url | mediaUrl" alt="" class="size-full object-cover" loading="lazy" />
            </button>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .nav-btn {
      position: absolute;
      top: 50%;
      translate: 0 -50%;
      display: grid;
      place-items: center;
      width: 2.75rem;
      height: 2.75rem;
      border-radius: 9999px;
      background: rgb(255 255 255 / 0.1);
      color: white;
      transition: background 150ms;
    }
    .nav-btn:hover {
      background: rgb(255 255 255 / 0.2);
    }
  `,
})
export class Lightbox {
  readonly images = input.required<LightboxImage[]>();
  readonly start = input(0);
  readonly closed = output<void>();

  protected readonly index = linkedSignal(() => Math.min(Math.max(this.start(), 0), this.images().length - 1));

  private readonly dialog = viewChild.required<ElementRef<HTMLElement>>('dialog');

  constructor() {
    // Lock page scroll while open (native and smooth); focus the dialog so keyboard users land inside it.
    const body = inject(DOCUMENT).body;
    const smoothScroll = inject(SmoothScroll);
    afterNextRender(() => {
      const previous = body.style.overflow;
      body.style.overflow = 'hidden';
      smoothScroll.stop();
      this.dialog().nativeElement.focus();
      this.restore = () => {
        body.style.overflow = previous;
        smoothScroll.start();
      };
    });
  }

  private restore: () => void = () => {};

  ngOnDestroy(): void {
    this.restore();
  }

  protected move(step: number): void {
    const count = this.images().length;
    this.index.update((i) => (i + step + count) % count);
  }
}
