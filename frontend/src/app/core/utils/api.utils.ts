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

/** "just now", "5 min ago", "3 h ago", "2 days ago"; older dates as "12 Dec 2026". */
export function timeAgo(value: string | Date | null | undefined, now = Date.now()): string {
  if (!value) return '';
  const date = typeof value === 'string' ? new Date(value) : value;
  const seconds = Math.max(0, Math.round((now - date.getTime()) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return days === 1 ? 'yesterday' : `${days} days ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Phone link helpers for admin screens. */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

/** WhatsApp chat link; 10-digit Indian numbers get the 91 country code. */
export function whatsappHref(phone: string, message = ''): string {
  let digits = phone.replace(/\D/g, '');
  if (digits.length === 10) digits = '91' + digits;
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}

/** Readable Indian phone numbers: "9810000101" → "98100 00101", "+919988776655" → "+91 99887 76655". */
export function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `${digits.slice(0, 5)} ${digits.slice(5)}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  return phone;
}
