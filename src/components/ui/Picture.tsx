import { fallbackSrc, getImage, srcSet, type ImageSlug } from '@/lib/images';

type PictureProps = {
  slug: ImageSlug;
  alt: string;
  sizes?: string;
  className?: string;
  /** The page's LCP image: eager, high fetch priority, decoded off the main thread. There is
   *  deliberately no <link rel="preload"> as well: in static HTML the preload scanner finds
   *  the <img> at once (the measured load delay is ~0), a preload made through
   *  ReactDOM.preload is replayed by the client whenever Next prefetches another route, and
   *  a hand-written <link> produced "preloaded but not used" console warnings. */
  priority?: boolean;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
};

/** AVIF with a WebP fallback from the pre-generated widths; intrinsic width/height come
 *  from the manifest so the browser reserves the box before the file arrives. */
export function Picture({
  slug,
  alt,
  sizes = '100vw',
  className,
  priority = false,
  loading,
  fetchPriority,
}: PictureProps) {
  const { width, height } = getImage(slug);

  return (
    <picture>
      <source type="image/avif" srcSet={srcSet(slug, 'avif')} sizes={sizes} />
      <source type="image/webp" srcSet={srcSet(slug, 'webp')} sizes={sizes} />
      <img
        src={fallbackSrc(slug)}
        alt={alt}
        width={width}
        height={height}
        className={className}
        loading={loading ?? (priority ? 'eager' : 'lazy')}
        fetchPriority={fetchPriority ?? (priority ? 'high' : 'auto')}
        decoding="async"
      />
    </picture>
  );
}
