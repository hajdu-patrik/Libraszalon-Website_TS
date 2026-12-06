import { about } from '@/content/pages/about';
import { getDirection } from '@/content/pages/contact';
import { firstMassage } from '@/content/pages/first-massage';
import { houseRules } from '@/content/pages/house-rules';
import { prices, priceRange, type PriceItem } from '@/content/prices';
import { pageSeo, type PageKey } from '@/content/seo';
import { services } from '@/content/services';
import { site } from '@/content/site';
import { getImage, largestImagePath, type ImageSlug } from '@/lib/images';
import { OG_IMAGE, absoluteUrl, documentTitle } from '@/lib/seo';

export type JsonLdNode = {
  '@type': string | string[];
  '@id'?: string;
  [property: string]: unknown;
};

export type JsonLdGraph = {
  '@context': 'https://schema.org';
  '@graph': JsonLdNode[];
};

const CURRENCY = 'HUF';
const LOGO = { path: '/icon-512.png', size: 512 } as const;

const IDS = {
  business: `${site.url}/#business`,
  website: `${site.url}/#website`,
  logo: `${site.url}/#logo`,
  person: `${absoluteUrl(pageSeo.about.path)}#person`,
  catalog: `${absoluteUrl(pageSeo.prices.path)}#arlista`,
  firstVisitHowTo: `${absoluteUrl(pageSeo.firstMassage.path)}#felkeszules`,
} as const;

const SERVICE_DESCRIPTIONS = new Map<ImageSlug, string>([
  ['about-room', firstMassage.assessment.body.split('. ').slice(0, 2).join('. ') + '.'],
  ...services.map((service) => [service.image, service.body] as const),
]);

const CITY_NODE = { '@type': 'City', name: site.address.city };
const DISTRICT_NODE = { '@type': 'AdministrativeArea', name: site.address.district };

const OPENING_HOURS_SPEC = [
  {
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: [...site.openingHours.days],
    opens: site.openingHours.opens,
    closes: site.openingHours.closes,
  },
];

function formatHuf(amount: number): string {
  return amount.toLocaleString(site.bcp47);
}

/** Recursively removes undefined, null, empty strings, and empty arrays/objects so
 *  validators never warn on blank schema properties. */
function prune(value: unknown): unknown {
  if (value === null || value === undefined || value === '') return undefined;
  if (Array.isArray(value)) {
    const cleaned = value.map(prune).filter((item) => item !== undefined);
    return cleaned.length > 0 ? cleaned : undefined;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      const cleaned = prune(item);
      if (cleaned !== undefined) out[key] = cleaned;
    }
    return Object.keys(out).length > 0 ? out : undefined;
  }
  return value;
}

const ESCAPE_JSON_LD: Record<string, string> = {
  '<': '\\u003c',
  '>': '\\u003e',
  '&': '\\u0026',
  '\u2028': '\\u2028',
  '\u2029': '\\u2029',
};

/** XSS-safe JSON-LD serialization escaping HTML and line-separator characters. */
export function serializeJsonLd(graph: JsonLdGraph): string {
  return JSON.stringify(prune(graph)).replace(/[<>&\u2028\u2029]/g, (ch) => ESCAPE_JSON_LD[ch]);
}

function createImageObject(slug: ImageSlug, caption?: string): JsonLdNode {
  const { width, height } = getImage(slug);
  const url = absoluteUrl(largestImagePath(slug));
  return {
    '@type': 'ImageObject',
    url,
    contentUrl: url,
    width,
    height,
    caption,
  };
}

function createBusinessNode(withCatalog: boolean): JsonLdNode {
  const parking = getDirection('parking');

  return {
    '@type': 'HealthAndBeautyBusiness',
    '@id': IDS.business,
    name: site.legalName,
    legalName: site.legalName,
    alternateName: site.name,
    description: pageSeo.home.description,
    slogan: site.tagline,
    url: absoluteUrl('/'),
    telephone: site.phone,
    email: site.email,
    image: [
      {
        '@type': 'ImageObject',
        url: OG_IMAGE.url,
        contentUrl: OG_IMAGE.url,
        width: OG_IMAGE.width,
        height: OG_IMAGE.height,
        caption: OG_IMAGE.alt,
      },
      createImageObject('hero'),
      createImageObject('about-room', about.roomAlt),
    ],
    logo: {
      '@type': 'ImageObject',
      '@id': IDS.logo,
      url: absoluteUrl(LOGO.path),
      contentUrl: absoluteUrl(LOGO.path),
      width: LOGO.size,
      height: LOGO.size,
      caption: site.legalName,
    },
    priceRange: `${formatHuf(priceRange.min)} Ft - ${formatHuf(priceRange.max)} Ft`,
    currenciesAccepted: CURRENCY,
    paymentAccepted: site.payment.accepted,
    address: {
      '@type': 'PostalAddress',
      streetAddress: site.address.street,
      addressLocality: site.address.city,
      addressRegion: site.address.city,
      postalCode: site.address.postalCode,
      addressCountry: site.address.country,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: site.geo.latitude,
      longitude: site.geo.longitude,
    },
    hasMap: site.social.googleMaps,
    areaServed: [DISTRICT_NODE, CITY_NODE],
    openingHoursSpecification: OPENING_HOURS_SPEC,
    amenityFeature: [{ '@type': 'LocationFeatureSpecification', name: parking.title, value: true }],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'reservations',
      telephone: site.phone,
      email: site.email,
      availableLanguage: site.lang,
      areaServed: site.address.country,
      hoursAvailable: OPENING_HOURS_SPEC,
    },
    knowsLanguage: site.lang,
    knowsAbout: services.map((service) => service.title),
    founder: { '@id': IDS.person },
    hasOfferCatalog: withCatalog ? { '@id': IDS.catalog } : undefined,
    sameAs: [site.social.facebook],
  };
}

function createPersonNode(): JsonLdNode {
  return {
    '@type': 'Person',
    '@id': IDS.person,
    name: site.owner,
    jobTitle: site.ownerTitle,
    description: pageSeo.about.description,
    url: absoluteUrl(pageSeo.about.path),
    image: createImageObject('about-detail', about.portraitAlt),
    worksFor: { '@id': IDS.business },
    hasOccupation: {
      '@type': 'Occupation',
      name: site.ownerTitle,
      occupationLocation: CITY_NODE,
    },
    alumniOf: { '@type': 'EducationalOrganization', name: about.education },
    knowsAbout: [...about.expertise],
    knowsLanguage: site.lang,
  };
}

function createWebsiteNode(): JsonLdNode {
  return {
    '@type': 'WebSite',
    '@id': IDS.website,
    url: absoluteUrl('/'),
    name: site.name,
    alternateName: site.legalName,
    description: pageSeo.home.description,
    inLanguage: site.bcp47,
    publisher: { '@id': IDS.business },
  };
}

function createServiceNode(item: PriceItem, index: number): JsonLdNode {
  const minutes = (item.duration.match(/\d+/g) ?? []).map(Number);
  const paired = minutes.length === item.amounts.length;
  const offerUrl = absoluteUrl(pageSeo.prices.path);
  const serviceDescription =
    item.note?.replace(/\n/g, ' ') ??
    (item.serviceImage ? SERVICE_DESCRIPTIONS.get(item.serviceImage) : undefined);

  const offers = item.amounts.map((price, i) => ({
    '@type': 'Offer',
    url: offerUrl,
    price,
    priceCurrency: CURRENCY,
    name: paired ? `${item.title}, ${minutes[i]} perc` : undefined,
  }));

  return {
    '@type': 'Service',
    '@id': `${offerUrl}#szolgaltatas-${index + 1}`,
    name: item.title,
    description: serviceDescription,
    image: item.serviceImage ? createImageObject(item.serviceImage, item.title) : undefined,
    serviceType: 'Masszázs',
    provider: { '@id': IDS.business },
    areaServed: [DISTRICT_NODE, CITY_NODE],
    termsOfService: absoluteUrl(pageSeo.houseRules.path),
    offers: offers.length === 1 ? offers[0] : offers,
  };
}

function createOfferCatalogNode(): JsonLdNode {
  return {
    '@type': 'OfferCatalog',
    '@id': IDS.catalog,
    name: 'Masszázsszolgáltatások',
    url: absoluteUrl(pageSeo.prices.path),
    provider: { '@id': IDS.business },
    itemListElement: prices.map(createServiceNode),
  };
}

function createHowToNode(): JsonLdNode {
  return {
    '@type': 'HowTo',
    '@id': IDS.firstVisitHowTo,
    name: firstMassage.title,
    description: pageSeo.firstMassage.description,
    totalTime: 'PT90M',
    inLanguage: site.bcp47,
    step: firstMassage.tips.items.map((text, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      text,
    })),
  };
}

function createBreadcrumbNode(trail: readonly PageKey[]): JsonLdNode {
  const crumbs = [pageSeo.home, ...trail.map((key) => pageSeo[key])];
  const current = crumbs[crumbs.length - 1];

  return {
    '@type': 'BreadcrumbList',
    '@id': `${absoluteUrl(current.path)}#breadcrumb`,
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.title,
      item: absoluteUrl(crumb.path),
    })),
  };
}

function createFaqEntities() {
  return houseRules.rules.map((rule) => ({
    '@type': 'Question',
    name: rule.question,
    acceptedAnswer: { '@type': 'Answer', text: rule.text },
  }));
}

/** Builder for a single @graph document with deterministic @id deduplication. */
class JsonLdGraphBuilder {
  private readonly nodes: JsonLdNode[] = [];
  private readonly seenIds = new Set<string>();

  add(node: JsonLdNode): this {
    if (node['@id']) {
      if (this.seenIds.has(node['@id'])) return this;
      this.seenIds.add(node['@id']);
    }
    this.nodes.push(node);
    return this;
  }

  build(): JsonLdGraph {
    return {
      '@context': 'https://schema.org',
      '@graph': this.nodes,
    };
  }
}

type PageSchemaSpec = {
  type: 'WebPage' | 'AboutPage' | 'ContactPage' | 'FAQPage';
  trail?: readonly PageKey[];
  catalog?: boolean;
  howTo?: boolean;
  mainEntityId?: string;
};

/** Declarative schema registry: every page's structured data contract lives in one place,
 *  preventing invalid combinations (e.g. FAQPage with a conflicting mainEntityId). */
const PAGE_SCHEMA_REGISTRY: Record<PageKey, PageSchemaSpec> = {
  home: { type: 'WebPage', catalog: true },
  about: { type: 'AboutPage', trail: ['about'], mainEntityId: IDS.person },
  prices: { type: 'WebPage', trail: ['prices'], catalog: true, mainEntityId: IDS.catalog },
  firstMassage: {
    type: 'WebPage',
    trail: ['prices', 'firstMassage'],
    howTo: true,
    mainEntityId: IDS.firstVisitHowTo,
  },
  houseRules: { type: 'FAQPage', trail: ['houseRules'] },
  contact: { type: 'ContactPage', trail: ['contact'], mainEntityId: IDS.business },
  privacy: { type: 'WebPage', trail: ['privacy'] },
};

/** Builds the unified @graph for a registered page. Testimonials are intentionally excluded
 *  from Review/AggregateRating markup because Google treats self-hosted testimonials as
 *  self-serving. */
export function buildPageJsonLd(key: PageKey): JsonLdGraph {
  const spec = PAGE_SCHEMA_REGISTRY[key];
  const page = pageSeo[key];
  const url = absoluteUrl(page.path);

  const builder = new JsonLdGraphBuilder()
    .add(createBusinessNode(Boolean(spec.catalog)))
    .add(createPersonNode())
    .add(createWebsiteNode());

  if (spec.catalog) builder.add(createOfferCatalogNode());
  if (spec.howTo) builder.add(createHowToNode());

  const mainEntity =
    spec.type === 'FAQPage'
      ? createFaqEntities()
      : spec.mainEntityId
        ? { '@id': spec.mainEntityId }
        : undefined;

  builder.add({
    '@type': spec.type,
    '@id': `${url}#webpage`,
    url,
    name: documentTitle(page),
    description: page.description,
    inLanguage: site.bcp47,
    dateModified: page.lastModified,
    isPartOf: { '@id': IDS.website },
    about: { '@id': IDS.business },
    publisher: { '@id': IDS.business },
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: OG_IMAGE.url,
      width: OG_IMAGE.width,
      height: OG_IMAGE.height,
    },
    mainEntity,
    breadcrumb: spec.trail ? { '@id': `${url}#breadcrumb` } : undefined,
  });

  if (spec.trail) builder.add(createBreadcrumbNode(spec.trail));

  return builder.build();
}
