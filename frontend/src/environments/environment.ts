// Production environment (used by `npm run build`). Set these before deploying, see DEPLOYMENT.md:
//   siteUrl   = the public website address (Render URL, or your own domain later), no trailing slash
//   apiUrl    = the API address + /api (MonsterASP URL)
//   assetsUrl = the API address without /api (uploaded photos are served from there)
export const environment = {
  production: true,
  siteName: 'SY Infinity Pvt. Ltd.',
  siteUrl: 'https://syinfinityproperties.com',
  apiUrl: 'https://syinfinity-api.tryasp.net/api',
  /** Base URL of the API host, used to resolve uploaded image paths (/uploads/...). */
  assetsUrl: 'https://syinfinity-api.tryasp.net',
  /** Fallback WhatsApp number (international format, digits only) until loaded from Website Settings. */
  whatsappNumber: '9355571729',
  googleMapsApiKey: '',
};
