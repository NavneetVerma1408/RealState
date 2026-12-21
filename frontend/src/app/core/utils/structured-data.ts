import { environment } from '../../../environments/environment';
import { SiteSettings } from '../models/home.models';
import { AreaUnit, PropertyDetail, PropertySummary } from '../models/property.models';
import { mediaUrl } from './api.utils';

/**
 * schema.org structured data (JSON-LD). Google reads it to understand the business
 * (name, address, phone, area served) and each listing (price, location, size), and shows
 * breadcrumbs in search results.
 */

type Json = Record<string, unknown>;

const ORGANIZATION_ID = `${environment.siteUrl}/#organization`;
const WEBSITE_ID = `${environment.siteUrl}/#website`;

export interface Crumb {
  name: string;
  /** Site-relative path. */
  path: string;
}

export function absoluteUrl(path: string): string {
  return environment.siteUrl + path;
}

/** Drops empty values so the JSON only carries what is known. */
function clean<T extends Json>(obj: T): T {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0)),
  ) as T;
}

/** The business (a real-estate agent is a LocalBusiness) and the website. Rendered on every page. */
export function siteSchema(settings: SiteSettings, siteName: string): Json {
  const s = (key: string) => (settings[key] ?? '').trim();
  const logo = mediaUrl(s('LogoUrl'));
  const image = logo ?? mediaUrl(s('AboutImageUrl')) ?? mediaUrl(s('HeroImageUrl'));
  const areas = s('ServiceAreas')
    .split(/[,\n]/)
    .map((a) => a.trim())
    .filter(Boolean)
    .map((name) => ({ '@type': 'Place', name }));
  const address =
    s('Address') || s('AddressCity')
      ? clean({
          '@type': 'PostalAddress',
          streetAddress: s('Address').replace(/\s*\n\s*/g, ', '),
          addressLocality: s('AddressCity'),
          addressRegion: s('AddressState'),
          postalCode: s('AddressPincode'),
          addressCountry: 'IN',
        })
      : undefined;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      clean({
        '@type': 'RealEstateAgent',
        '@id': ORGANIZATION_ID,
        name: siteName,
        url: environment.siteUrl + '/',
        description: s('Tagline'),
        logo,
        image,
        telephone: s('Phone'),
        email: s('Email'),
        address,
        hasMap: s('GoogleBusinessUrl'),
        areaServed: areas,
        priceRange: '₹₹',
        sameAs: ['FacebookUrl', 'InstagramUrl', 'YoutubeUrl', 'LinkedInUrl', 'GoogleBusinessUrl'].map(s).filter(Boolean),
      }),
      {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        url: environment.siteUrl + '/',
        name: siteName,
        inLanguage: 'en-IN',
        publisher: { '@id': ORGANIZATION_ID },
      },
    ],
  };
}

/** What a page is: schema.org has a WebPage subtype for each kind of page on this site. */
export type PageType = 'WebPage' | 'AboutPage' | 'ContactPage' | 'CollectionPage';

/** The page itself, linked to the website, the business, its breadcrumbs and its main content. */
export function webPageSchema(page: {
  type: PageType;
  url: string;
  name: string;
  description?: string;
  image?: string;
  breadcrumbId?: string;
  mainEntityId?: string;
}): Json {
  return clean({
    '@type': page.type,
    '@id': `${page.url}#webpage`,
    url: page.url,
    name: page.name,
    description: page.description,
    inLanguage: 'en-IN',
    isPartOf: { '@id': WEBSITE_ID },
    // A page without content of its own (home, about, contact) is about the business.
    about: page.mainEntityId ? undefined : { '@id': ORGANIZATION_ID },
    mainEntity: page.mainEntityId ? { '@id': page.mainEntityId } : undefined,
    primaryImageOfPage: page.image ? { '@type': 'ImageObject', url: page.image } : undefined,
    breadcrumb: page.breadcrumbId ? { '@id': page.breadcrumbId } : undefined,
  });
}

export function breadcrumbSchema(crumbs: Crumb[], id?: string): Json {
  return {
    '@type': 'BreadcrumbList',
    ...(id ? { '@id': id } : {}),
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: absoluteUrl(c.path),
    })),
  };
}

/** The properties shown on a listing page. */
export function itemListSchema(items: PropertySummary[], startPosition = 1): Json {
  return {
    '@type': 'ItemList',
    itemListElement: items.map((p, i) => ({
      '@type': 'ListItem',
      position: startPosition + i,
      url: absoluteUrl(`/property/${p.slug}`),
      name: p.title,
    })),
  };
}

/** UN/CEFACT unit codes used by schema.org QuantitativeValue. */
const UNIT_CODES: Record<AreaUnit, string> = { SqFt: 'FTK', SqMeter: 'MTK', SqYard: 'YDK', Acre: 'ACR' };

/** A property page: the listing with its offer (price) and the place itself. */
export function propertySchema(p: PropertyDetail, path: string, description: string): Json {
  const url = absoluteUrl(path);
  const images = p.images.filter((i) => i.imageType === 'Gallery').map((i) => mediaUrl(i.url)).filter(Boolean);
  const area = p.builtUpArea ?? p.carpetArea ?? p.plotArea;
  const isBuilding = !!(p.bhk || p.builtUpArea || p.carpetArea);

  const place = clean({
    '@type': isBuilding ? 'Accommodation' : 'Place',
    name: p.title,
    numberOfRooms: p.bhk ?? undefined,
    numberOfBedrooms: p.bhk ?? undefined,
    numberOfBathroomsTotal: p.bathrooms ?? undefined,
    floorLevel: p.floorNumber !== null ? String(p.floorNumber) : undefined,
    floorSize: area ? { '@type': 'QuantitativeValue', value: area, unitCode: UNIT_CODES[p.areaUnit] } : undefined,
    address: clean({
      '@type': 'PostalAddress',
      streetAddress: p.address || p.locality.name,
      addressLocality: p.city.name,
      addressRegion: p.stateName,
      postalCode: p.pincode,
      addressCountry: 'IN',
    }),
    geo:
      p.latitude !== null && p.longitude !== null
        ? { '@type': 'GeoCoordinates', latitude: p.latitude, longitude: p.longitude }
        : undefined,
    amenityFeature: p.amenities.map((a) => ({ '@type': 'LocationFeatureSpecification', name: a.name, value: true })),
  });

  return clean({
    '@type': 'RealEstateListing',
    '@id': `${url}#listing`,
    url,
    name: p.title,
    description,
    image: images,
    datePosted: p.createdAt,
    dateModified: p.updatedAt ?? undefined,
    about: place,
    offers: {
      '@type': 'Offer',
      price: p.price,
      priceCurrency: 'INR',
      availability: p.status === 'Sold' ? 'https://schema.org/SoldOut' : p.status === 'UnderConstruction' ? 'https://schema.org/PreOrder' : 'https://schema.org/InStock',
      url,
      seller: { '@id': ORGANIZATION_ID },
    },
    provider: { '@id': ORGANIZATION_ID },
  });
}

/** Wraps page-level nodes in one JSON-LD document. */
export function graph(...nodes: (Json | null | undefined)[]): Json {
  return { '@context': 'https://schema.org', '@graph': nodes.filter(Boolean) };
}
