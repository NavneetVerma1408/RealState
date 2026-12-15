import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';

import { PropertyImage, PropertyImageType } from '../../../../core/models/property.models';
import { AdminApi } from '../../../../core/services/admin-api.service';
import { apiErrorMessage } from '../../../../core/utils/api.utils';
import { SelectField, SelectOption } from '../../../../shared/components/select/select';
import { MediaUrlPipe } from '../../../../shared/pipes/media-url.pipe';

/** Photos and floor plans of a property: upload, cover selection, ordering, delete. */
@Component({
  selector: 'app-property-images',
  imports: [FormsModule, MediaUrlPipe, SelectField],
  template: `
    <section class="card space-y-5 p-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="font-semibold text-slate-900">Photos &amp; floor plans</h2>
          <p class="text-sm text-slate-500">The cover photo is shown on listing cards and the home page.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <app-select class="w-40" ariaLabel="Upload as" [options]="uploadTypes" [(ngModel)]="uploadType" />
          <label class="btn-primary cursor-pointer" [class.pointer-events-none]="busy()">
            {{ uploading() ? 'Uploading…' : 'Upload' }}
            <input type="file" multiple accept=".jpg,.jpeg,.png,.webp" class="sr-only" (change)="upload($event)" [disabled]="busy()" />
          </label>
        </div>
      </div>

      @if (error()) {
        <p class="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{{ error() }}</p>
      }

      @for (group of groups(); track group.type) {
        <div>
          <h3 class="text-sm font-medium text-slate-700">{{ group.label }} ({{ group.images.length }})</h3>
          @if (group.images.length) {
            <ul class="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              @for (img of group.images; track img.id; let first = $first; let last = $last) {
                <li class="overflow-hidden rounded-lg border bg-white" [class]="img.isCover ? 'border-brand-500 ring-2 ring-brand-500/30' : 'border-slate-200'">
                  <div class="relative aspect-[4/3] bg-slate-100">
                    <img [src]="img.url | mediaUrl" [alt]="img.caption ?? ''" class="size-full object-cover" loading="lazy" />
                    @if (img.isCover) {
                      <span class="absolute top-2 left-2 rounded bg-brand-600 px-2 py-0.5 text-xs font-semibold text-white">Cover</span>
                    }
                  </div>
                  <div class="flex items-center justify-between gap-1 px-2 py-1.5 text-xs">
                    <div class="flex gap-1">
                      <button type="button" class="rounded px-1.5 py-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30" [disabled]="first || busy()" (click)="move(img, -1)" aria-label="Move left">←</button>
                      <button type="button" class="rounded px-1.5 py-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30" [disabled]="last || busy()" (click)="move(img, 1)" aria-label="Move right">→</button>
                    </div>
                    <div class="flex gap-2">
                      @if (group.type === 'Gallery' && !img.isCover) {
                        <button type="button" class="font-medium text-brand-700 hover:underline" [disabled]="busy()" (click)="setCover(img)">Set cover</button>
                      }
                      <button type="button" class="font-medium text-red-600 hover:underline" [disabled]="busy()" (click)="remove(img)">Delete</button>
                    </div>
                  </div>
                </li>
              }
            </ul>
          } @else {
            <p class="mt-2 text-sm text-slate-500">None uploaded yet.</p>
          }
        </div>
      }
    </section>
  `,
})
export class PropertyImages {
  private readonly api = inject(AdminApi);

  readonly propertyId = input.required<number>();
  /** Initial images (from the loaded property); afterwards the API responses are used. */
  readonly initialImages = input.required<PropertyImage[]>({ alias: 'images' });

  protected readonly images = linkedSignal(() => this.initialImages());
  protected readonly uploading = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected uploadType: PropertyImageType = 'Gallery';
  protected readonly uploadTypes: SelectOption<PropertyImageType>[] = [
    { value: 'Gallery', label: 'Photos' },
    { value: 'FloorPlan', label: 'Floor plans' },
  ];

  protected readonly groups = computed(() => {
    const sorted = [...this.images()].sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id);
    return [
      { type: 'Gallery' as const, label: 'Photos', images: sorted.filter((i) => i.imageType === 'Gallery') },
      { type: 'FloorPlan' as const, label: 'Floor plans', images: sorted.filter((i) => i.imageType === 'FloorPlan') },
    ];
  });

  protected upload(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!files.length) return;

    this.uploading.set(true);
    this.run(this.api.uploadPropertyImages(this.propertyId(), files, this.uploadType), () => this.uploading.set(false));
  }

  protected setCover(img: PropertyImage): void {
    this.run(this.api.setCoverImage(this.propertyId(), img.id));
  }

  protected remove(img: PropertyImage): void {
    if (!confirm('Delete this image?')) return;
    this.run(this.api.deletePropertyImage(this.propertyId(), img.id));
  }

  /** Swaps the image with its neighbour in the same group, then saves the full order. */
  protected move(img: PropertyImage, direction: -1 | 1): void {
    const ordered = this.groups().flatMap((g) => g.images);
    const group = ordered.filter((i) => i.imageType === img.imageType);
    const neighbour = group[group.indexOf(img) + direction];
    if (!neighbour) return;

    const a = ordered.indexOf(img);
    const b = ordered.indexOf(neighbour);
    [ordered[a], ordered[b]] = [ordered[b], ordered[a]];
    this.run(this.api.reorderImages(this.propertyId(), ordered.map((i) => i.id)));
  }

  private run(request: Observable<PropertyImage[]>, done?: () => void): void {
    this.busy.set(true);
    this.error.set(null);
    request.subscribe({
      next: (images) => {
        this.images.set(images);
        this.busy.set(false);
        done?.();
      },
      error: (err) => {
        this.error.set(apiErrorMessage(err));
        this.busy.set(false);
        done?.();
      },
    });
  }
}
