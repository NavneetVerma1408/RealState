import { environment } from '../../../environments/environment';

/** Builds a WhatsApp click-to-chat link (https://wa.me/...). */
export function whatsappLink(message: string, phone = environment.whatsappNumber): string {
  return `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
}

/** Social sharing links for a property page. */
export function shareLinks(path: string, title: string) {
  const url = encodeURIComponent(environment.siteUrl + path);
  const text = encodeURIComponent(title);
  return {
    whatsapp: `https://wa.me/?text=${text}%20${url}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
    x: `https://x.com/intent/post?url=${url}&text=${text}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
  };
}

/** Google Maps embed URL for a lat/lng (no API key required). */
export function mapEmbedUrl(lat: number, lng: number, zoom = 15): string {
  return `https://maps.google.com/maps?q=${lat},${lng}&z=${zoom}&output=embed`;
}

/** Formats an INR price as e.g. ₹85 L / ₹1.2 Cr. */
export function formatPrice(value: number): string {
  if (value >= 1_00_00_000) return `₹${+(value / 1_00_00_000).toFixed(2)} Cr`;
  if (value >= 1_00_000) return `₹${+(value / 1_00_000).toFixed(2)} L`;
  return `₹${value.toLocaleString('en-IN')}`;
}
