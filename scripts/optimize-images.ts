import { createHash } from 'node:crypto';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { basename, extname, join } from 'node:path';
import sharp from 'sharp';

/**
 * Builds public/images (AVIF + WebP at every width), src/lib/images.manifest.json, the
 * favicons and the Open Graph image from the originals in assets/raw. The originals were
 * migrated from the former WordPress site and stay out of git; each is named <slug>.<ext>.
 *
 * public/images and public/og are served with a one-year immutable cache, so every file
 * name carries a short hash of its bytes ("hero-640.3f9a1c2b.avif"): a re-run that changes
 * a picture changes its URLs, and visitors never keep a stale copy. Both directories are
 * emptied first so superseded files do not pile up. The manifests are the only place that
 * knows the hashes; the code builds every URL from them (src/lib/images.ts, src/lib/seo.ts).
 */

type RawAsset = {
  slug: string;
  /** Emit this single width only (logo mark, avatars). */
  fixedWidth?: number;
  /** Stop the responsive set here when the slot is never wider. */
  maxWidth?: number;
  /** Exact widths, for a slot too small for the standard set (the 77px header logo). */
  widths?: number[];
  /** Section textures shown at 7% opacity, so they take far harder compression. */
  decorative?: boolean;
};

const RAW_ASSETS: RawAsset[] = [
  { slug: 'logo', widths: [160, 320] },
  { slug: 'mark', fixedWidth: 512 },
  { slug: 'hero' },
  { slug: 'service-aromatherapy', maxWidth: 960 },
  { slug: 'service-swedish', maxWidth: 960 },
  { slug: 'service-cupping', maxWidth: 960 },
  { slug: 'service-voucher', maxWidth: 960 },
  { slug: 'service-lymphatic', maxWidth: 960 },
  { slug: 'service-reflexology', maxWidth: 960 },
  { slug: 'avatar-male', fixedWidth: 128 },
  { slug: 'avatar-female', fixedWidth: 128 },
  { slug: 'about-portrait', maxWidth: 1280 },
  { slug: 'about-room', maxWidth: 1280 },
  { slug: 'about-detail', maxWidth: 1280 },
  { slug: 'bg-home', decorative: true },
  { slug: 'bg-about', decorative: true },
  { slug: 'bg-prices', decorative: true },
  { slug: 'bg-prices-alt', decorative: true },
  { slug: 'bg-first-massage', decorative: true },
];

const RESPONSIVE_WIDTHS = [320, 640, 960, 1280, 1920];

const RAW_DIR = 'assets/raw';
const OUT_DIR = 'public/images';
const OG_DIR = 'public/og';
const MANIFEST_PATH = 'src/lib/images.manifest.json';
const STATIC_MANIFEST_PATH = 'src/lib/static-assets.json';

const OG_SIZE = { width: 1200, height: 630 } as const;

const QUALITY = {
  photo: { avif: { quality: 55, effort: 6 }, webp: { quality: 78, effort: 5 } },
  decorative: { avif: { quality: 32, effort: 6 }, webp: { quality: 55, effort: 5 } },
} as const;

type ManifestEntry = { width: number; height: number; widths: number[]; hash: string };

function shortHash(buffers: Buffer[]): string {
  const hash = createHash('sha256');
  for (const buffer of buffers) hash.update(buffer);
  return hash.digest('hex').slice(0, 8);
}

async function main() {
  await rm(OUT_DIR, { recursive: true, force: true });
  await rm(OG_DIR, { recursive: true, force: true });
  await mkdir(OUT_DIR, { recursive: true });

  const files = await readdir(RAW_DIR);
  const bySlug = new Map(files.map((file) => [basename(file, extname(file)), file]));
  const manifest: Record<string, ManifestEntry> = {};
  let bytes = 0;

  for (const asset of RAW_ASSETS) {
    const file = bySlug.get(asset.slug);
    if (!file) throw new Error(`Missing original for "${asset.slug}" in ${RAW_DIR}`);

    const input = join(RAW_DIR, file);
    const meta = await sharp(input).metadata();
    if (!meta.width || !meta.height) throw new Error(`Unreadable dimensions for ${input}`);

    const ceiling = Math.min(asset.maxWidth ?? Infinity, meta.width);
    const widths = asset.fixedWidth
      ? [Math.min(asset.fixedWidth, meta.width)]
      : (asset.widths ?? RESPONSIVE_WIDTHS).filter((width) => width <= ceiling);
    if (widths.length === 0) widths.push(ceiling);

    const quality = QUALITY[asset.decorative ? 'decorative' : 'photo'];

    const encoded: { width: number; format: 'avif' | 'webp'; data: Buffer }[] = [];
    for (const width of widths) {
      const pipeline = sharp(input).resize({ width, withoutEnlargement: true });
      for (const format of ['avif', 'webp'] as const) {
        const data = await pipeline.clone().toFormat(format, quality[format]).toBuffer();
        encoded.push({ width, format, data });
      }
    }

    // One hash per slug, over every variant: any change to the picture, its widths or the
    // encoder settings renames the whole set, so srcset candidates never mix generations.
    const hash = shortHash(encoded.map(({ data }) => data));
    for (const { width, format, data } of encoded) {
      await writeFile(join(OUT_DIR, `${asset.slug}-${width}.${hash}.${format}`), data);
      bytes += data.length;
    }

    const largest = widths[widths.length - 1];
    manifest[asset.slug] = {
      width: largest,
      height: Math.round((meta.height / meta.width) * largest),
      widths,
      hash,
    };
    console.log(`  ${asset.slug.padEnd(22)} ${hash}  ${meta.width}x${meta.height}  ->  ${widths.join(', ')}`);
  }

  await writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n');
  await buildIcons();
  await buildOgImage();

  console.log(`\n${Object.keys(manifest).length} assets, ${(bytes / 1024 / 1024).toFixed(2)} MB emitted.`);
}

/** The icons keep stable URLs (Next serves src/app/*icon.png with its own content hash in
 *  the query string; icon-192/512 are what the web manifest points at) and a short cache
 *  in vercel.json instead of an immutable one. */
async function buildIcons() {
  const base = sharp(join(RAW_DIR, 'mark.png')).flatten({ background: '#ffffff' });
  const targets: [number, string][] = [
    [32, 'src/app/icon.png'],
    [180, 'src/app/apple-icon.png'],
    [192, 'public/icon-192.png'],
    [512, 'public/icon-512.png'],
  ];

  for (const [size, out] of targets) {
    await base.clone().resize(size, size, { fit: 'contain', background: '#ffffff' }).png().toFile(out);
  }
  console.log(`  icons                  ${targets.map(([, out]) => out).join(', ')}`);
}

async function buildOgImage() {
  await mkdir(OG_DIR, { recursive: true });
  const data = await sharp(join(RAW_DIR, 'hero.webp'))
    .resize(OG_SIZE.width, OG_SIZE.height, { fit: 'cover', position: 'attention' })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();

  const file = `default.${shortHash([data])}.jpg`;
  await writeFile(join(OG_DIR, file), data);
  await writeFile(
    STATIC_MANIFEST_PATH,
    JSON.stringify({ ogImage: { path: `/og/${file}`, ...OG_SIZE } }, null, 2) + '\n',
  );
  console.log(`  og                     ${OG_DIR}/${file}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
