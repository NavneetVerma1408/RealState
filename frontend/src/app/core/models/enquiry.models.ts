export type EnquiryType = 'General' | 'SiteVisit' | 'CallBack' | 'WhatsApp';
export type EnquiryStatus =
  | 'New' | 'Contacted' | 'SiteVisitScheduled' | 'SiteVisitDone' | 'Converted' | 'Closed';

/** Public enquiry form payload: no login required, always linked to a property. */
export interface CreateEnquiryRequest {
  propertyId: number;
  fullName: string;
  phone: string;
  email?: string;
  message?: string;
  type: EnquiryType;
  preferredVisitDate?: string;
}

export interface ContactMessageRequest {
  fullName: string;
  phone: string;
  email?: string;
  subject?: string;
  message: string;
}
