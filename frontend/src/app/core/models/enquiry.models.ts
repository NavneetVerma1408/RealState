import { PagedRequest } from './api.models';
import { PropertyStatus } from './property.models';

// ---- Enums (mirror the backend, serialised as strings) ---------------------------

export type EnquiryStatus = 'New' | 'Contacted' | 'SiteVisitScheduled' | 'SiteVisitDone' | 'Converted' | 'Closed';
export type AdminEnquiryType = 'General' | 'SiteVisit' | 'CallBack' | 'WhatsApp';

/** Workflow order; `tone` drives the badge colour. */
export const ENQUIRY_STATUSES: { value: EnquiryStatus; label: string; tone: string }[] = [
  { value: 'New', label: 'New', tone: 'bg-blue-50 text-blue-700 ring-blue-200' },
  { value: 'Contacted', label: 'Contacted', tone: 'bg-amber-50 text-amber-700 ring-amber-200' },
  { value: 'SiteVisitScheduled', label: 'Visit scheduled', tone: 'bg-violet-50 text-violet-700 ring-violet-200' },
  { value: 'SiteVisitDone', label: 'Visit done', tone: 'bg-indigo-50 text-indigo-700 ring-indigo-200' },
  { value: 'Converted', label: 'Converted', tone: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  { value: 'Closed', label: 'Closed', tone: 'bg-slate-100 text-slate-600 ring-slate-200' },
];

export const ENQUIRY_TYPES: { value: AdminEnquiryType; label: string }[] = [
  { value: 'General', label: 'Details request' },
  { value: 'SiteVisit', label: 'Site visit' },
  { value: 'CallBack', label: 'Call back' },
  { value: 'WhatsApp', label: 'WhatsApp' },
];

/** Suggestions for where an enquiry entered by the team came from. */
export const ENQUIRY_SOURCES = ['Phone', 'WhatsApp', 'Walk-in', 'Referral', 'Email', 'Property portal', 'Other'];

export function enquiryStatusLabel(status: EnquiryStatus): string {
  return ENQUIRY_STATUSES.find((s) => s.value === status)?.label ?? status;
}

export function enquiryStatusTone(status: EnquiryStatus): string {
  return ENQUIRY_STATUSES.find((s) => s.value === status)?.tone ?? 'bg-slate-100 text-slate-600 ring-slate-200';
}

export function enquiryTypeLabel(type: AdminEnquiryType): string {
  return ENQUIRY_TYPES.find((t) => t.value === type)?.label ?? type;
}

// ---- Enquiries -----------------------------------------------------------------

export interface EnquiryCustomer {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  enquiryCount: number;
}

export interface EnquiryProperty {
  id: number;
  propertyCode: string;
  title: string;
  slug: string;
  price: number;
  localityName: string;
  cityName: string;
  coverImageUrl: string | null;
  status: PropertyStatus;
  isPublished: boolean;
  /** The property was deleted after the enquiry came in. */
  isDeleted: boolean;
}

export interface Enquiry {
  id: number;
  type: AdminEnquiryType;
  status: EnquiryStatus;
  source: string | null;
  message: string | null;
  /** yyyy-MM-dd */
  preferredVisitDate: string | null;
  adminNotes: string | null;
  customer: EnquiryCustomer;
  property: EnquiryProperty;
  createdAt: string;
  updatedAt: string | null;
}

export interface EnquiryQuery extends PagedRequest {
  search?: string;
  status?: EnquiryStatus | null;
  type?: AdminEnquiryType | null;
  propertyId?: number | null;
  customerId?: number | null;
  /** yyyy-MM-dd, received date (inclusive). */
  from?: string | null;
  to?: string | null;
}

export interface EnquirySummary {
  total: number;
  byStatus: Record<EnquiryStatus, number>;
  unreadMessages: number;
}

export interface AdminCreateEnquiryRequest {
  propertyId: number;
  fullName: string;
  phone: string;
  email: string | null;
  type: AdminEnquiryType;
  status: EnquiryStatus;
  message: string | null;
  preferredVisitDate: string | null;
  source: string | null;
  adminNotes: string | null;
}

export interface UpdateEnquiryRequest {
  status: EnquiryStatus;
  preferredVisitDate: string | null;
  adminNotes: string | null;
}

export interface PropertyOption {
  id: number;
  propertyCode: string;
  title: string;
  localityName: string;
  cityName: string;
  status: PropertyStatus;
  isPublished: boolean;
}

// ---- Customers -------------------------------------------------------------------

export interface CustomerListItem {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  city: string | null;
  enquiryCount: number;
  lastEnquiryAt: string | null;
  createdAt: string;
}

export interface CustomerDetail {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  city: string | null;
  notes: string | null;
  enquiries: Enquiry[];
  createdAt: string;
  updatedAt: string | null;
}

export interface SaveCustomerRequest {
  fullName: string;
  phone: string;
  email: string | null;
  city: string | null;
  notes: string | null;
}

// ---- Contact messages ----------------------------------------------------------------

export interface ContactMessage {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  subject: string | null;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface ContactMessageQuery extends PagedRequest {
  search?: string;
  isRead?: boolean | null;
}

/** POST /api/contact */
export interface CreateContactMessageRequest {
  fullName: string;
  phone: string;
  email: string | null;
  subject: string | null;
  message: string;
  /** Honeypot: always empty for people. */
  website: string;
}
