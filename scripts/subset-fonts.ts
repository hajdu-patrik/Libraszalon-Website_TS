import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import subsetFont from 'subset-font';

/**
 * Builds the self-hosted web fonts: public/fonts/*.woff2, src/app/fonts.css (the
 * @font-face rules and the size-adjusted fallbacks) and src/lib/fonts.manifest.json (the
 * files layout.tsx preloads, and the faces src/lib/fonts.ts adds only after the page has
 * loaded).
 *
 * The sources in assets/fonts are Google Fonts' own "latin" and "latin-ext" variable files
 * (SIL Open Font License 1.1; the copyright and licence notices stay in each subset's name
 * table). Google's latin-ext file carries some 900 glyphs, but Hungarian needs only ő/Ő and
 * ű/Ű from it, so each family is cut to two faces that the browser picks by unicode-range:
 * "latin" (ASCII, Latin-1, general punctuation, €, ™) and "hu" (the four letters). The
 * weight axis is narrowed to the weights the stylesheet uses. Together this takes the fonts
 * a page downloads before its first photo from about 210 KB to about 52 KB, which matters
 * most on a slow phone connection, where they compete with that photo for bandwidth.
 *
 * Only the two "latin" files of the first screen's faces are preloaded. Left to the
 * stylesheet they arrived after the first paint, and the swap re-wrapped body text enough
 * to cost a layout shift (CLS 0.06 on the contact page); at 50 KB together, preloading
 * them made no measurable difference to the Largest Contentful Paint.
 *
 * Every file name carries a short hash of its bytes, so the one-year immutable cache on
 * /fonts/ can never serve a stale font. Run with `npm run fonts` after changing a source.
 */

type Family = {
  /** CSS family name; also the "<name> Fallback" face below. */
  name: string;
  /** Prefix of the source files and of the generated ones. */
  file: string;
  /** Custom property the theme reads (globals.css: --font-heading, --font-body, --font-script). */
  variable: string;
  /** Weight range kept from the variable font; [n, n] for a static font. */
  weight: [number, number];
  /** "preload": the first screen's text, an @font-face in fonts.css whose latin file
   *  layout.tsx preloads. "deferred": only below the fold, so its faces are not in the stylesheet (the browser would fetch them as
   *  soon as the footer is laid out, while the first photo still loads) but are added by
   *  FONT_BOOTSTRAP (src/lib/fonts.ts) once the page has loaded; until then the
   *  metric-matched fallback shows. */
  load: 'preload' | 'deferred';
  /** Metric overrides for the local fallback, as next/font computed them, so the swap
   *  from the fallback to the web font does not shift the layout. */
  fallback: { local: string; ascent: string; descent: string; lineGap: string; sizeAdjust: string };
};

const FAMILIES: Family[] = [
  {
    name: 'Cormorant Garamond',
    file: 'cormorant-garamond',
    variable: '--font-cormorant',
    weight: [500, 600],
    load: 'preload',
    fallback: { local: 'Times New Roman', ascent: '95.27%', descent: '29.59%', lineGap: '0%', sizeAdjust: '96.98%' },
  },
  {
    name: 'Source Sans 3',
    file: 'source-sans-3',
    variable: '--font-source-sans',
    weight: [400, 600],
    load: 'preload',
    fallback: { local: 'Arial', ascent: '109.21%', descent: '42.66%', lineGap: '0%', sizeAdjust: '93.76%' },
  },
  {
    name: 'Caveat',
    file: 'caveat',
    variable: '--font-caveat',
    weight: [400, 400],
    // Only below the fold (footer tagline, call-to-action, closing lines), and 46 KB even
    // cut down: its contextual alternates are what make it look handwritten.
    load: 'deferred',
    fallback: { local: 'Arial', ascent: '124.77%', descent: '38.99%', lineGap: '0%', sizeAdjust: '76.94%' },
  },
];

type Range = [number, number];

const SUBSETS: { key: 'latin' | 'hu'; source: string; ranges: Range[] }[] = [
  {
    key: 'latin',
    source: 'latin',
    ranges: [
      [0x20, 0x7e],
      [0xa0, 0xff],
      [0x2000, 0x206f],
      [0x20ac, 0x20ac],
      [0x2122, 0x2122],
    ],
  },
  {
    key: 'hu',
    source: 'latin-ext',
    ranges: [
      [0x150, 0x151],
      [0x170, 0x171],
    ],
  },
];

const SOURCE_DIR = 'assets/fonts';
const OUT_DIR = 'public/fonts';
const CSS_PATH = 'src/app/fonts.css';
const MANIFEST_PATH = 'src/lib/fonts.manifest.json';

/** Copyright, licence description and licence URL. */
const PRESERVE_NAME_IDS = [0, 13, 14];

function rangesText(ranges: Range[]): string {
  let text = '';
  for (const [from, to] of ranges) {
    for (let code = from; code <= to; code += 1) text += String.fromCodePoint(code);
  }
  return text;
}

function unicodeRange(ranges: Range[]): string {
  const hex = (code: number) => code.toString(16).toUpperCase();
  return ranges.map(([from, to]) => (from === to ? `U+${hex(from)}` : `U+${hex(from)}-${hex(to)}`)).join(', ');
}

function shortHash(data: Buffer): string {
  return createHash('sha256').update(data).digest('hex').slice(0, 8);
}

async function main() {
  await rm(OUT_DIR, { recursive: true, force: true });
  await mkdir(OUT_DIR, { recursive: true });

  const css: string[] = [
    '/* Generated by scripts/subset-fonts.ts (npm run fonts). Do not edit by hand. */',
    '',
  ];
  const preload: string[] = [];
  const deferred: { family: string; url: string; weight: string; unicodeRange: string }[] = [];
  const rootVariables: string[] = [];

  for (const family of FAMILIES) {
    const [min, max] = family.weight;

    for (const subset of SUBSETS) {
      const source = await readFile(join(SOURCE_DIR, `${family.file}-${subset.source}.woff2`));
      const output = await subsetFont(source, rangesText(subset.ranges), {
        targetFormat: 'woff2',
        preserveNameIds: PRESERVE_NAME_IDS,
        // A single weight is a static font (Caveat) and has no axis to narrow.
        ...(min !== max && { variationAxes: { wght: { min, max } } }),
      });

      const name = `${family.file}-${subset.key}.${shortHash(output)}.woff2`;
      const url = `/fonts/${name}`;
      const weight = min === max ? `${min}` : `${min} ${max}`;
      await writeFile(join(OUT_DIR, name), output);
      console.log(`${name.padEnd(42)} ${(output.length / 1024).toFixed(1)} KB`);

      if (family.load === 'deferred') {
        deferred.push({ family: family.name, url, weight, unicodeRange: unicodeRange(subset.ranges) });
        continue;
      }
      if (subset.key === 'latin') preload.push(url);

      css.push(
        '@font-face {',
        `  font-family: '${family.name}';`,
        '  font-style: normal;',
        `  font-weight: ${weight};`,
        '  font-display: swap;',
        `  src: url('${url}') format('woff2');`,
        `  unicode-range: ${unicodeRange(subset.ranges)};`,
        '}',
        '',
      );
    }

    const { local, ascent, descent, lineGap, sizeAdjust } = family.fallback;
    css.push(
      '@font-face {',
      `  font-family: '${family.name} Fallback';`,
      `  src: local('${local}');`,
      `  ascent-override: ${ascent};`,
      `  descent-override: ${descent};`,
      `  line-gap-override: ${lineGap};`,
      `  size-adjust: ${sizeAdjust};`,
      '}',
      '',
    );
    rootVariables.push(`  ${family.variable}: '${family.name}', '${family.name} Fallback';`);
  }

  css.push(':root {', ...rootVariables, '}', '');

  await writeFile(CSS_PATH, css.join('\n'));
  await writeFile(MANIFEST_PATH, `${JSON.stringify({ preload, deferred }, null, 2)}\n`);

  const files = await readdir(OUT_DIR);
  console.log(`\n${files.length} files in ${OUT_DIR}, ${CSS_PATH}, ${MANIFEST_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
