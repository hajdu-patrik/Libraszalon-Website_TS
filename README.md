# Custom Website for Libra Masszázs Szalon

![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat&logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-black?style=flat&logo=next.js&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat&logo=tailwind-css&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployment-Vercel-000000?style=flat&logo=vercel&logoColor=white)
![Status](https://img.shields.io/badge/Status-Production_Ready-success?style=flat)
![License](https://img.shields.io/badge/License-Proprietary-red?style=flat)

This repository contains the source code for the official website of **Libra Masszázs Szalon**, a massage studio in Budapest's 2nd district run by a certified medical masseuse.

The project replaces a legacy WordPress + Elementor installation. The content and visual character were deliberately preserved; the technical foundation was rebuilt from scratch around statically prerendered pages, mobile-first 320px responsiveness, WCAG 2.2 AA accessibility, and 2026 SEO/GEO agent readiness.

---

## Live Production

**The application is deployed and accessible at:**
**[https://libraszalon.hu](https://libraszalon.hu)**

---

## Key Engineering Features

* **Statically Prerendered Architecture with Agent Content Negotiation:** Every page is statically prerendered (SSG) at build time with zero database or runtime data dependency. A lightweight Next.js 16 `src/proxy.ts` serves RFC 9110 `Accept: text/markdown` responses (including true HTTP 404 Markdown responses with `Vary: Accept`) to AI agents while browsers receive edge-cached static HTML.
* **Content–Presentation Separation:** Every piece of copy, price, opening hour, and policy lives in the typed `src/content/` layer, feeding HTML pages, JSON-LD `@graph`, `/llms.txt`, `/llms-full.txt`, per-page Markdown views, and `/.well-known/agent-skills/` from one source of truth.
* **320px Mobile-First & Tone-Aware Design System:** One Tailwind CSS v4 `@theme` holds colours, fluid typography, spacing, safe-area gutters (`viewportFit: 'cover'`), container-query cards (`@container`), shadows, and CSS-only motion honoring `prefers-reduced-motion` and `forced-colors`.
* **2026 SEO & GEO Stack:** Unified schema.org `@graph` per page (`HealthAndBeautyBusiness`, `Person`, `OfferCatalog`, `FAQPage`, `HowTo`, `BreadcrumbList`), `Content-Signal` in `robots.txt`, RFC 8288 `Link` discovery headers, `/.well-known/agent-skills/index.json` with SHA-256 digest, `/llms.txt` & `/llms-full.txt`, GDPR privacy page (`/adatkezeles/`), and 308 trust-anchor redirects (`/about`, `/contact`, `/privacy`).
* **Automated Quality Gate:** `npm run verify` boots `next start` and audits all seven pages plus 404 across nine viewport configurations (320px through 1440px, `320x256` reflow, `200%` text resize), axe-core WCAG 2.2 AA, no-JS rendering, keyboard flows, and HTTP/SEO/GEO contracts.
* **Performance-First Assets & Privacy:** Pre-generated responsive AVIF + WebP image sets (`npm run assets`), self-hosted Hungarian-subset WOFF2 fonts (`npm run fonts`), and cookieless Vercel Analytics + Speed Insights loaded after idle.

---

## Technology Stack

* **Framework:** [Next.js 16](https://nextjs.org/) (App Router, SSG + Proxy)
* **Language:** [TypeScript](https://www.typescriptlang.org/)
* **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
* **Typography:** Cormorant Garamond, Source Sans 3, and Caveat, self-hosted and subsetted with [subset-font](https://github.com/papandreou/subset-font) (`npm run fonts`)
* **Imaging:** [Sharp](https://sharp.pixelplumbing.com/) (`npm run assets`)
* **Quality Gate:** [Playwright](https://playwright.dev/) + [axe-core](https://github.com/dequelabs/axe-core) (`npm run verify`)
* **Deployment:** [Vercel](https://vercel.com/)

---

## Caching

Response headers and redirects live in `next.config.ts` (shared with `src/proxy.ts` via `src/lib/security-headers.ts`):

| Path | `Cache-Control` | Why |
| :--- | :--- | :--- |
| `/_next/static/*`, `/images/*`, `/og/*`, `/fonts/*` | `max-age=31536000, immutable` | Content-hashed filenames ensure updates always use a new URL. `/og/*` also emits `Cross-Origin-Resource-Policy: cross-origin`. |
| `/favicon.ico`, `/icon*.png`, `/apple-icon.png` | `max-age=604800` | Rarely change; HTML links hashed `?icon.<hash>` URLs. |
| `/manifest.webmanifest` | `max-age=86400` | Rarely changes, not hashed. |
| `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`, `/.well-known/*` | `max-age=3600, stale-while-revalidate=86400` | Crawler & agent discovery endpoints; `/llms*.txt` and `/.well-known/*` also emit `X-Robots-Tag: noindex`. |
| HTML & Markdown pages | `max-age=0, must-revalidate` + `Vary: Accept` | Always revalidated at the edge with safe `Accept` content-negotiation caching. |

---

## License

Copyright (c) Hajdú Patrik Zsolt. All rights reserved.

Proprietary, commissioned work published for demonstration and portfolio purposes only. No rights to use, copy, modify or distribute it are granted. See [LICENSE.md](LICENSE.md) for the full terms.
