import type { MetadataRoute } from 'next';
import { pageSeo, type PageKey } from '@/content/seo';
import { services } from '@/content/services';
import { absoluteUrl } from '@/lib/seo';
import { largestImagePath, type ImageSlug } from '@/lib/images';

export const dynamic = 'force-static';

/** The photographs that carry meaning on each page (the decorative backgrounds are left
 *  out), listed so Google Images can associate them with the page that shows them. */
const PAGE_IMAGES: Partial<Record<PageKey, ImageSlug[]>> = {
  home: services.map((service) => service.image),
  about: ['about-detail', 'about-room'],
  firstMassage: ['about-room'],
};

/** lastModified comes from the content layer, not the build time: a lastmod that changes on
 *  every deploy is ignored by search engines, a truthful one is used to schedule crawls. */
export default function sitemap(): MetadataRoute.Sitemap {
  return (Object.keys(pageSeo) as PageKey[]).map((key) => {
    const page = pageSeo[key];
    const images = PAGE_IMAGES[key];

    return {
      url: absoluteUrl(page.path),
      lastModified: page.lastModified,
      changeFrequency: 'monthly',
      priority: page.priority,
      ...(images && { images: images.map((slug) => absoluteUrl(largestImagePath(slug))) }),
    };
  });
}
