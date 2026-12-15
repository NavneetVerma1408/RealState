import { HttpErrorResponse, HttpParams } from '@angular/common/http';

import { environment } from '../../../environments/environment';
import { ProblemDetails } from '../models/api.models';

/** Resolves an uploaded file path (/uploads/...) to a full URL on the API host. */
export function mediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  return /^(https?:)?\/\//.test(url) || url.startsWith('data:') ? url : environment.assetsUrl + url;
}

/** Readable message from an API error (ProblemDetails detail / validation errors). */
export function apiErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (!(error instanceof HttpErrorResponse)) return fallback;
  if (error.status === 0) return 'Cannot reach the server. Check that the API is running.';

  const problem = error.error as ProblemDetails | null;
  if (problem?.errors) {
    const messages = Object.values(problem.errors).flat();
    if (messages.length) return messages.join(' ');
  }
  return problem?.detail || problem?.title || fallback;
}

/** Builds query params, skipping null / undefined / empty-string values. */
export function toHttpParams(query: object): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === null || value === undefined || value === '') continue;
    params = params.set(key, String(value));
  }
  return params;
}
