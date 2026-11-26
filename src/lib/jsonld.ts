import { about } from '@/content/pages/about';
import { contact } from '@/content/pages/contact';
import { houseRules } from '@/content/pages/house-rules';
import { prices, priceRange, type PriceItem } from '@/content/prices';
import { pageSeo, type PageKey } from '@/content/seo';
import { services } from '@/content/services';
import { site } from '@/content/site';
import { getImage, largestImagePath, type ImageSlug } from '@/lib/images';
import { OG_IMAGE, absoluteUrl, documentTitle } from '@/lib/seo';

/** One schema.org node. Nodes are linked by "@id" and delivered as a single "@graph" per
 *  page (see pageGraphJsonLd), so every reference resolves inside the same document. */
export type JsonLdNode = {
  '@type': string | string[];
  '@id'?: string;
  [property: string]: unknown;
};

export type JsonLdGraph = {
  '@context': 'https://schema.org';
  '@graph': JsonLdNode[];
};

const LANGUAGE = 'hu';
const LOCALE = 'hu-HU';
const CURRENCY = 'HUF';

const BUSINESS_ID = `${site.url}/#business`;
const WEBSITE_ID = `${site.url}/#website`;
const LOGO_ID = `${site.url}/#logo`;
const PERSON_ID = `${absoluteUrl(pageSeo.about.path)}#person`;
const CATALOG_ID = `${absoluteUrl(pageSeo.prices.path)}#arlista`;

/** The logo is the square brand mark; the PNG is the format every crawler can read. */
const LOGO = { path: '/icon-512.png', size: 512 } as const;

/** The owner's areas of expertise are the courses and techniques the about page lists, so
 *  nothing here is a claim the visible copy does not make. */
const OWNER_EXPERTISE = [
  'Svédmasszázs',
  'Gyógymasszázs',
  'Nyirokmasszázs',
  'Köpölyözés',
  'Kinesio-tape',
  'Triggerpont terápia',
  'Fascialazító technikák',
  'Talpreflexológia',
];

const EDUCATION = 'Nemzetközi Masszázs Akadémia';

/** Exported so a page can name its main entity: the owner on the about page, the business
 *  on the contact page. */
export const PERSON_NODE_ID = PERSON_ID;
export const BUSINESS_NODE_ID = BUSINESS_ID;

function formatHuf(amount: number) {
  return amount.toLocaleString('hu-HU');
}

function imageObject(slug: ImageSlug, caption?: string): JsonLdNode {
  const { width, height } = getImage(slug);
  const url = absoluteUrl(largestImagePath(slug));
  return {
    '@type': 'ImageObject',
    url,
    contentUrl: url,
    width,
    height,
    ...(caption && { caption }),
  };
}

const city = { '@type': 'City', name: site.address.city };

function businessNode(withCatalog: boolean): JsonLdNode {
  const parking = contact.directions.items.find((item) => item.icon === 'parking');

  return {
    '@type': 'HealthAndBeautyBusiness',
    '@id': BUSINESS_ID,
    name: site.legalName,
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
      imageObject('hero'),
      imageObject('about-room', about.roomAlt),
    ],
    logo: {
      '@type': 'ImageObject',
      '@id': LOGO_ID,
      url: absoluteUrl(LOGO.path),
      contentUrl: absoluteUrl(LOGO.path),
      width: LOGO.size,
      height: LOGO.size,
      caption: site.legalName,
    },
    priceRange: `${formatHuf(priceRange.min)} Ft - ${formatHuf(priceRange.max)} Ft`,
    currenciesAccepted: CURRENCY,
    paymentAccepted: 'Készpénz, OTP SZÉP Kártya, átutalás',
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
    areaServed: city,
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: site.openingHours.days,
        opens: site.openingHours.opens,
        closes: site.openingHours.closes,
      },
    ],
    ...(parking && {
      amenityFeature: [{ '@type': 'LocationFeatureSpecification', name: parking.title, value: true }],
    }),
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'reservations',
      telephone: site.phone,
      email: site.email,
      availableLanguage: LANGUAGE,
      areaServed: site.address.country,
    },
    knowsLanguage: LANGUAGE,
    knowsAbout: services.map((service) => service.title),
    founder: { '@id': PERSON_ID },
    ...(withCatalog && { hasOfferCatalog: { '@id': CATALOG_ID } }),
    sameAs: [site.social.facebook],
  };
}

function personNode(): JsonLdNode {
  return {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: site.owner,
    jobTitle: site.ownerTitle,
    url: absoluteUrl(pageSeo.about.path),
    image: imageObject('about-detail', about.portraitAlt),
    worksFor: { '@id': BUSINESS_ID },
    alumniOf: { '@type': 'EducationalOrganization', name: EDUCATION },
    knowsAbout: OWNER_EXPERTISE,
    knowsLanguage: LANGUAGE,
  };
}

function websiteNode(): JsonLdNode {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: absoluteUrl('/'),
    name: site.name,
    alternateName: site.legalName,
    description: pageSeo.home.description,
    inLanguage: LOCALE,
    publisher: { '@id': BUSINESS_ID },
  };
}

/** "60 / 90 perc" with prices [14000, 19000] pairs up as 60 -> 14.000 and 90 -> 19.000; when
 *  the counts do not match, the durations are left off rather than guessed. */
function serviceNode(item: PriceItem, index: number): JsonLdNode {
  const minutes = (item.duration.match(/\d+/g) ?? []).map(Number);
  const paired = minutes.length === item.amounts.length;

  const offers = item.amounts.map((price, i) => ({
    '@type': 'Offer',
    price,
    priceCurrency: CURRENCY,
    ...(paired && { name: `${item.title}, ${minutes[i]} perc` }),
  }));

  return {
    '@type': 'Service',
    '@id': `${absoluteUrl(pageSeo.prices.path)}#szolgaltatas-${index + 1}`,
    name: item.title,
    ...(item.note && { description: item.note.replace(/\n/g, ' ') }),
    serviceType: 'Masszázs',
    provider: { '@id': BUSINESS_ID },
    areaServed: city,
    termsOfService: absoluteUrl(pageSeo.houseRules.path),
    offers: offers.length === 1 ? offers[0] : offers,
  };
}

function catalogNode(): JsonLdNode {
  return {
    '@type': 'OfferCatalog',
    '@id': CATALOG_ID,
    name: 'Masszázsszolgáltatások',
    url: absoluteUrl(pageSeo.prices.path),
    provider: { '@id': BUSINESS_ID },
    itemListElement: prices.map(serviceNode),
  };
}

function breadcrumbNode(trail: PageKey[]): JsonLdNode {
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

function faqEntities() {
  return houseRules.rules.map((rule) => ({
    '@type': 'Question',
    name: rule.question,
    acceptedAnswer: { '@type': 'Answer', text: rule.text },
  }));
}

type PageGraphOptions = {
  type?: 'WebPage' | 'AboutPage' | 'ContactPage' | 'FAQPage';
  /** Pages between Főoldal and this one, outermost first. Omit for the home page: Google
   *  needs at least two crumbs, and a trail of one is not a trail. */
  trail?: PageKey[];
  /** What the page is mainly about, as an "@id" (the owner on the about page, ...). */
  mainEntity?: string;
  /** The OfferCatalog node, on the pages that describe the services and their prices. */
  catalog?: boolean;
};

/** Everything one page tells crawlers, in one "@graph": the business, its owner and the
 *  website (the same on every page), then this page, its breadcrumb and page-specific data.
 *  No review or rating markup: the testimonials are the business's own, which Google
 *  treats as self-serving. */
export function pageGraphJsonLd(key: PageKey, options: PageGraphOptions = {}): JsonLdGraph {
  const { type = 'WebPage', trail, mainEntity, catalog = false } = options;
  const page = pageSeo[key];
  const url = absoluteUrl(page.path);

  const nodes: JsonLdNode[] = [businessNode(catalog), personNode(), websiteNode()];
  if (catalog) nodes.push(catalogNode());

  nodes.push({
    '@type': type,
    '@id': `${url}#webpage`,
    url,
    name: documentTitle(page),
    description: page.description,
    inLanguage: LOCALE,
    dateModified: page.lastModified,
    isPartOf: { '@id': WEBSITE_ID },
    about: { '@id': BUSINESS_ID },
    ...(mainEntity && { mainEntity: { '@id': mainEntity } }),
    ...(type === 'FAQPage' && { mainEntity: faqEntities() }),
    ...(trail && { breadcrumb: { '@id': `${url}#breadcrumb` } }),
  });

  if (trail) nodes.push(breadcrumbNode(trail));

  return { '@context': 'https://schema.org', '@graph': nodes };
}
