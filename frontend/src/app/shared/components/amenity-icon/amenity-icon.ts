import { Component, computed, input } from '@angular/core';

import { resolveAmenityIcon } from '../../amenity-icons';

/**
 * Renders an amenity's Lucide icon as inline SVG (works during server rendering).
 * Size and colour come from the host: <app-amenity-icon class="size-5 text-brand-600" [icon]="a.icon" [name]="a.name" />
 */
@Component({
  selector: 'app-amenity-icon',
  host: { class: 'inline-block shrink-0', 'aria-hidden': 'true' },
  template: `
    <svg class="size-full" viewBox="0 0 24 24" fill="none" stroke="currentColor" [attr.stroke-width]="strokeWidth()" stroke-linecap="round" stroke-linejoin="round">
      @for (el of node(); track $index) {
        @let a = el[1];
        @switch (el[0]) {
          @case ('path') {
            <svg:path [attr.d]="a['d']" />
          }
          @case ('circle') {
            <svg:circle [attr.cx]="a['cx']" [attr.cy]="a['cy']" [attr.r]="a['r']" />
          }
          @case ('rect') {
            <svg:rect [attr.x]="a['x']" [attr.y]="a['y']" [attr.width]="a['width']" [attr.height]="a['height']" [attr.rx]="a['rx']" [attr.ry]="a['ry']" />
          }
          @case ('line') {
            <svg:line [attr.x1]="a['x1']" [attr.y1]="a['y1']" [attr.x2]="a['x2']" [attr.y2]="a['y2']" />
          }
          @case ('polyline') {
            <svg:polyline [attr.points]="a['points']" />
          }
          @case ('polygon') {
            <svg:polygon [attr.points]="a['points']" />
          }
          @case ('ellipse') {
            <svg:ellipse [attr.cx]="a['cx']" [attr.cy]="a['cy']" [attr.rx]="a['rx']" [attr.ry]="a['ry']" />
          }
        }
      }
    </svg>
  `,
})
export class AmenityIconComponent {
  /** Stored icon key (may be empty: the icon is then guessed from the name). */
  readonly icon = input<string | null | undefined>(null);
  readonly name = input('');
  readonly strokeWidth = input(2);

  protected readonly node = computed(() => resolveAmenityIcon(this.icon(), this.name()).node as [string, Record<string, string | number>][]);
}
