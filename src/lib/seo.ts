import type { Metadata, Viewport } from 'next';
import { notFound } from '@/content/pages/not-found';
import { pageSeo, type PageSeo } from '@/content/seo';
import { site } from '@/content/site';
import staticAssets from '@/lib/static-assets.json';

export const THEME_COLOR = '#211d1c';

/** The share image's file name carries a content hash (scripts/optimize-images.ts), because
 *  /og/ is served immutable: a re-generated picture is a new URL, never a stale cache hit. */
export const OG_IMAGE = {
  url: `${site.url}${staticAssets.ogImage.path}`,
  width: staticAssets.ogImage.width,
  height: staticAssets.ogImage.height,
  alt: `${site.legalName}, ${site.address.city}`,
  type: 'image/jpeg',
} as const;

export function absoluteUrl(path: string): string {
  return `${site.url}${path}`;
}

/** "Page - Libra Masszázs Szalon": the full business name in every title, so a result
 *  reads as the salon even where the page name alone ("Árak") says nothing. */
function pageTitle(title: string): string {
  return `${title} - ${site.legalName}`;
}

export function documentTitle(page: PageSeo): string {
  return page.documentTitle ?? pageTitle(page.title);
}

export function buildMetadata(page: PageSeo): Metadata {
  const url = absoluteUrl(page.path);
  const title = documentTitle(page);

  return {
    title: { absolute: title },
    description: page.description,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      locale: site.locale,
      url,
      siteName: site.name,
      title,
      description: page.description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: page.description,
      images: [{ url: OG_IMAGE.url, alt: OG_IMAGE.alt, width: OG_IMAGE.width, height: OG_IMAGE.height }],
    },
  };
}

export const rootMetadata: Metadata = {
  metadataBase: new URL(site.url),
  title: pageSeo.home.documentTitle,
  description: pageSeo.home.description,
  applicationName: site.name,
  authors: [{ name: site.owner }],
  creator: site.owner,
  publisher: site.legalName,
  /* The preview limits sit on the generic robots tag as well as Googlebot's: Bing and the
     other crawlers read "robots", and "max-image-preview:large" is what allows the large
     image previews in results and AI answers. */
  robots: {
    index: true,
    follow: true,
    'max-image-preview': 'large',
    'max-snippet': -1,
    'max-video-preview': -1,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  /* Legacy geo tags: ignored by Google, still read by Bing and some directories. */
  other: {
    'geo.region': 'HU-BU',
    'geo.placename': site.address.city,
    'geo.position': `${site.geo.latitude};${site.geo.longitude}`,
    ICBM: `${site.geo.latitude}, ${site.geo.longitude}`,
  },
};

export const rootViewport: Viewport = {
  themeColor: THEME_COLOR,
  colorScheme: 'light',
};

// No robots field: Next already emits noindex for the not-found boundary.
export const notFoundMetadata: Metadata = {
  title: { absolute: pageTitle(notFound.title) },
};
