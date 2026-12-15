import { Pipe, PipeTransform } from '@angular/core';

import { mediaUrl } from '../../core/utils/api.utils';

/** Turns an uploaded file path (/uploads/...) into a full URL on the API host. */
@Pipe({ name: 'mediaUrl' })
export class MediaUrlPipe implements PipeTransform {
  transform(url: string | null | undefined): string | null {
    return mediaUrl(url);
  }
}
