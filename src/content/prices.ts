import type { ImageSlug } from '@/lib/images';

export type PriceItem = {
  duration: string;
  title: string;
  note?: string;
  price: string;
  amounts: number[];
  /** Matching service image slug for structured data enrichment. */
  serviceImage?: ImageSlug;
};

export const prices: PriceItem[] = [
  {
    duration: '90 perc',
    title: 'Az első masszázs alkalom',
    note: 'Szóbeli állapotfelméréssel egybekötött diagnosztikai célú masszázs',
    price: '19.000\u00A0Ft',
    amounts: [19000],
    serviceImage: 'about-room',
  },
  {
    duration: '60 / 90 perc',
    title: 'Klasszikus svédmasszázs',
    note: 'Testrészek kiválasztása panaszok és állapot függvényében',
    price: '14.000\u00A0Ft / 19.000\u00A0Ft',
    amounts: [14000, 19000],
    serviceImage: 'service-swedish',
  },
  {
    duration: '60 / 90 perc',
    title: 'Köpölyös fascia mobilizáló masszázs',
    price: '14.000\u00A0Ft / 19.000\u00A0Ft',
    amounts: [14000, 19000],
    serviceImage: 'service-cupping',
  },
  {
    duration: '60 / 90 perc',
    title: 'Nyirokdrenázs',
    note: '(Nyiroködéma esetén I-es stádiumig)',
    price: '14.000\u00A0Ft / 19.000\u00A0Ft',
    amounts: [14000, 19000],
    serviceImage: 'service-lymphatic',
  },
  {
    duration: '60 perc',
    title: 'Reflexzónák ismeretén alapuló talpmasszázs',
    price: '14.000\u00A0Ft',
    amounts: [14000],
    serviceImage: 'service-reflexology',
  },
];

export const priceRange = (() => {
  const all = prices.flatMap((p) => p.amounts);
  return { min: Math.min(...all), max: Math.max(...all) };
})();
