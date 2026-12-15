import { Pipe, PipeTransform } from '@angular/core';

import { formatPrice } from '../../core/utils/share.utils';

/** INR price in Indian units: ₹85 L, ₹1.2 Cr. */
@Pipe({ name: 'price' })
export class PricePipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return value === null || value === undefined ? '' : formatPrice(value);
  }
}
