import { Component, forwardRef, inject, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { AdminApi, UploadFolder } from '../../../core/services/admin-api.service';
import { apiErrorMessage } from '../../../core/utils/api.utils';
import { MediaUrlPipe } from '../../pipes/media-url.pipe';

/**
 * Form control holding an image URL: uploads the chosen file to the API and stores the
 * returned URL. Usage: <app-image-upload formControlName="imageUrl" folder="categories" />
 */
@Component({
  selector: 'app-image-upload',
  imports: [MediaUrlPipe],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ImageUpload), multi: true }],
  template: `
    <div class="flex items-start gap-4">
      <div class="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50" [class]="previewClass()">
        @if (value()) {
          <img [src]="value() | mediaUrl" alt="" class="size-full object-cover" />
        } @else {
          <span class="text-xs text-slate-400">No image</span>
        }
      </div>
      <div class="space-y-2">
        <label class="btn-outline cursor-pointer" [class.pointer-events-none]="uploading() || disabled()">
          {{ uploading() ? 'Uploading…' : value() ? 'Replace image' : 'Upload image' }}
          <input type="file" accept=".jpg,.jpeg,.png,.webp" class="sr-only" (change)="onFile($event)" [disabled]="uploading() || disabled()" />
        </label>
        @if (value() && !uploading()) {
          <button type="button" class="block text-sm text-red-600 hover:underline" (click)="clear()" [disabled]="disabled()">Remove</button>
        }
        <p class="text-xs text-slate-500">JPG, PNG or WebP, up to 5 MB.</p>
        @if (error()) {
          <p class="text-sm text-red-600">{{ error() }}</p>
        }
      </div>
    </div>
  `,
})
export class ImageUpload implements ControlValueAccessor {
  private readonly api = inject(AdminApi);

  readonly folder = input.required<UploadFolder>();
  /** Extra classes for the preview box, e.g. a wider aspect ratio for banners. */
  readonly previewClass = input('');

  protected readonly value = signal<string | null>(null);
  protected readonly uploading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly disabled = signal(false);

  private onChange: (value: string | null) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string | null): void {
    this.value.set(value || null);
  }
  registerOnChange(fn: (value: string | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }

  protected onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // allow choosing the same file again
    if (!file) return;

    this.error.set(null);
    this.uploading.set(true);
    this.api.uploadImage(file, this.folder()).subscribe({
      next: (url) => {
        this.uploading.set(false);
        this.set(url);
      },
      error: (err) => {
        this.uploading.set(false);
        this.error.set(apiErrorMessage(err, 'Upload failed.'));
      },
    });
  }

  protected clear(): void {
    this.set(null);
  }

  private set(url: string | null): void {
    this.value.set(url);
    this.onChange(url);
    this.onTouched();
  }
}
