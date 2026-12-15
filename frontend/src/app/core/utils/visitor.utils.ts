/**
 * Remembers the visitor's contact details (on their own device only) after they send an enquiry
 * or a message, so the next form is pre-filled. Browser only; a no-op during server rendering.
 */
export interface VisitorDetails {
  fullName: string;
  phone: string;
  email: string;
}

const KEY = 're_visitor';

export function loadVisitorDetails(): VisitorDetails | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<VisitorDetails>;
    return { fullName: v.fullName ?? '', phone: v.phone ?? '', email: v.email ?? '' };
  } catch {
    return null;
  }
}

export function saveVisitorDetails(details: VisitorDetails): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, JSON.stringify(details));
  } catch {
    /* storage full or blocked: not important */
  }
}
