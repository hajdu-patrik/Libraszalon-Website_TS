import { createHash } from 'node:crypto';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { basename, extname, join } from 'node:path';
import sharp from 'sharp';

/**
 * Builds public/images (AVIF + WebP at every width), src/lib/images.manifest.json, the
 * favicons and the Open Graph image from the originals in assets/raw. The originals stay
 * out of git; each is named <slug>.<ext>.
 *
 * public/images and public/og are served with a one-year immutable cache, so every file
 * name carries a short hash of its bytes ("hero-640.3f9a1c2b.avif"). Both directories are
 * emptied first so superseded files do not pile up.
 */

type ImagePreset = 'hero' | 'service' | 'about' | 'header' | 'texture' | 'avatar' | 'logo' | 'mark';

type RawAsset = {
  slug: string;
  preset: ImagePreset;
};

type QualityTier = 'photo' | 'header' | 'texture';

type PresetConfig = {
  quality: QualityTier;
  widths?: readonly number[];
  fixedWidth?: number;
  maxWidth?: number;
};

const RESPONSIVE_WIDTHS = [320, 640, 960, 1280, 1920] as const;

const PRESETS: Record<ImagePreset, PresetConfig> = {
  hero: { quality: 'photo' },
  service: { quality: 'photo', maxWidth: 960 },
  about: { quality: 'photo', maxWidth: 1280 },
  header: { quality: 'header' },
  texture: { quality: 'texture', maxWidth: 1280 },
  avatar: { quality: 'photo', fixedWidth: 128 },
  logo: { quality: 'photo', widths: [160, 320] },
  mark: { quality: 'photo', widths: [192, 384] },
};

const RAW_ASSETS: readonly RawAsset[] = [
  { slug: 'logo', preset: 'logo' },
  { slug: 'mark', preset: 'mark' },
  { slug: 'hero', preset: 'hero' },
  { slug: 'service-aromatherapy', preset: 'header' },
  { slug: 'service-swedish', preset: 'service' },
  { slug: 'service-cupping', preset: 'service' },
  { slug: 'service-lymphatic', preset: 'service' },
  { slug: 'service-reflexology', preset: 'service' },
  { slug: 'avatar-male', preset: 'avatar' },
  { slug: 'avatar-female', preset: 'avatar' },
  { slug: 'about-room', preset: 'about' },
  { slug: 'about-detail', preset: 'about' },
  { slug: 'bg-home', preset: 'texture' },
  { slug: 'bg-about', preset: 'header' },
  { slug: 'bg-prices', preset: 'header' },
  { slug: 'bg-prices-alt', preset: 'header' },
  { slug: 'bg-first-massage', preset: 'header' },
];

const RAW_DIR = 'assets/raw';
const OUT_DIR = 'public/images';
const OG_DIR = 'public/og';
const MANIFEST_PATH = 'src/lib/images.manifest.json';
const STATIC_MANIFEST_PATH = 'src/lib/static-assets.json';

const OG_SIZE = { width: 1200, height: 630 } as const;

const QUALITY: Record<QualityTier, { avif: { quality: number; effort: number }; webp: { quality: number; effort: number } }> = {
  photo: { avif: { quality: 55, effort: 6 }, webp: { quality: 78, effort: 5 } },
  header: { avif: { quality: 46, effort: 6 }, webp: { quality: 70, effort: 5 } },
  texture: { avif: { quality: 32, effort: 6 }, webp: { quality: 55, effort: 5 } },
};

type ManifestEntry = { width: number; height: number; widths: number[]; hash: string };

function shortHash(buffers: Buffer[]): string {
  const hash = createHash('sha256');
  for (const buffer of buffers) hash.update(buffer);
  return hash.digest('hex').slice(0, 8);
}

function resolveWidths(config: PresetConfig, sourceWidth: number): number[] {
  const ceiling = Math.min(config.maxWidth ?? Infinity, sourceWidth);
  if (config.fixedWidth) return [Math.min(config.fixedWidth, sourceWidth)];

  const candidates = (config.widths ?? RESPONSIVE_WIDTHS).filter((width) => width <= ceiling);
  return candidates.length > 0 ? [...candidates] : [ceiling];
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

    const config = PRESETS[asset.preset];
    const widths = resolveWidths(config, meta.width);
    const quality = QUALITY[config.quality];

    const encoded: { width: number; format: 'avif' | 'webp'; data: Buffer }[] = [];
    for (const width of widths) {
      const pipeline = sharp(input).resize({ width, withoutEnlargement: true });
      for (const format of ['avif', 'webp'] as const) {
        const data = await pipeline.clone().toFormat(format, quality[format]).toBuffer();
        encoded.push({ width, format, data });
      }
    }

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
