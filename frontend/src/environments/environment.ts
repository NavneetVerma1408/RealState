// Production environment (used by `npm run build`). Set these before deploying, see DEPLOYMENT.md:
//   siteUrl   = the public website address (Render URL, or your own domain later), no trailing slash
//   apiUrl    = the API address + /api (MonsterASP URL)
//   assetsUrl = the API address without /api (uploaded photos are served from there)
export const environment = {
  production: true,
  siteName: 'Real Estate',
  siteUrl: 'https://real-estate-web.onrender.com',
  apiUrl: 'https://YOUR-API.runasp.net/api',
  /** Base URL of the API host, used to resolve uploaded image paths (/uploads/...). */
  assetsUrl: 'https://YOUR-API.runasp.net',
  /** Fallback WhatsApp number (international format, digits only) until loaded from Website Settings. */
  whatsappNumber: '910000000000',
  googleMapsApiKey: '',
};
