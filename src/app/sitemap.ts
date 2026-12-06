import type { MetadataRoute } from 'next';
import { allPageKeys, pageSeo, type PageKey } from '@/content/seo';
import { services } from '@/content/services';
import { site } from '@/content/site';
import { largestImagePath, type ImageSlug } from '@/lib/images';
import { absoluteUrl } from '@/lib/seo';

export const dynamic = 'force-static';

/** Content photographs on each page (decorative textures excluded), so Google Images
 *  associates each photo with the page that shows it. */
const PAGE_IMAGES: Partial<Record<PageKey, ImageSlug[]>> = {
  home: ['hero', ...services.map((service) => service.image)],
  about: ['about-detail', 'about-room'],
  firstMassage: ['about-room'],
};

/** lastModified comes from the content layer rather than build time, so search engines
 *  see truthful change dates. */
export default function sitemap(): MetadataRoute.Sitemap {
  return allPageKeys.map((key) => {
    const page = pageSeo[key];
    const url = absoluteUrl(page.path);
    const images = PAGE_IMAGES[key];

    return {
      url,
      lastModified: page.lastModified,
      changeFrequency: 'monthly',
      priority: page.priority,
      alternates: {
        languages: {
          [site.bcp47]: url,
          'x-default': url,
        },
      },
      ...(images && { images: images.map((slug) => absoluteUrl(largestImagePath(slug))) }),
    };
  });
}
