import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';
import {
  BASE_SECURITY_HEADERS,
  HOME_LINK_HEADER,
  NON_HTML_CSP,
  buildHtmlCsp,
} from './src/lib/security-headers';

export default function nextConfig(phase: string): NextConfig {
  const isDev = phase === PHASE_DEVELOPMENT_SERVER;

  return {
    /* Every page stays statically prerendered (SSG) because none reads dynamic request
       state; dropping `output: 'export'` enables Next.js 16 `src/proxy.ts` for RFC 9110
       `Accept: text/markdown` content negotiation and 308 trust-anchor redirects. */
    trailingSlash: true,
    poweredByHeader: false,
    /* Pre-generated AVIF/WebP sets live in public/images/ (npm run assets). */
    images: { unoptimized: true },
    /* Don't write AGENTS.md / CLAUDE.md into the repo on `next dev`; since 16.5 this takes both switches. */
    agentRules: false,
    experimental: { agentUpgrade: false },

    async redirects() {
      return [
        { source: '/about', destination: '/bemutatkozas/', permanent: true },
        { source: '/contact', destination: '/kapcsolat/', permanent: true },
        { source: '/privacy', destination: '/adatkezeles/', permanent: true },
        { source: '/privacy-policy', destination: '/adatkezeles/', permanent: true },
        { source: '/adatvedelem', destination: '/adatkezeles/', permanent: true },
      ];
    },

    async headers() {
      return [
        {
          source: '/:path*',
          headers: [
            ...BASE_SECURITY_HEADERS,
            { key: 'Content-Security-Policy', value: buildHtmlCsp(isDev) },
          ],
        },
        {
          source: '/',
          headers: [{ key: 'Link', value: HOME_LINK_HEADER }],
        },
        {
          source:
            '/((?!_next/static/|images/|og/|fonts/|\\.well-known/|favicon\\.ico$|icon\\.png$|apple-icon\\.png$|icon-192\\.png$|icon-512\\.png$|manifest\\.webmanifest$|robots\\.txt$|sitemap\\.xml$|llms\\.txt$|llms-full\\.txt$).*)',
          headers: [
            { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
            { key: 'Vary', value: 'Accept' },
          ],
        },
        {
          source: '/images/:path*',
          headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
        },
        {
          source: '/og/:path*',
          headers: [
            { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
            { key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
          ],
        },
        {
          source: '/fonts/:path*',
          headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
        },
        {
          source: '/(favicon\\.ico|icon\\.png|apple-icon\\.png|icon-192\\.png|icon-512\\.png)',
          headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }],
        },
        {
          source: '/manifest.webmanifest',
          headers: [{ key: 'Cache-Control', value: 'public, max-age=86400' }],
        },
        {
          source: '/(robots\\.txt|sitemap\\.xml)',
          headers: [
            { key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' },
            { key: 'Content-Security-Policy', value: NON_HTML_CSP },
          ],
        },
        {
          source: '/(llms\\.txt|llms-full\\.txt)',
          headers: [
            { key: 'Content-Type', value: 'text/plain; charset=utf-8' },
            { key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' },
            { key: 'X-Robots-Tag', value: 'noindex' },
            { key: 'Content-Security-Policy', value: NON_HTML_CSP },
          ],
        },
        {
          source: '/.well-known/:path*',
          headers: [
            { key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' },
            { key: 'X-Robots-Tag', value: 'noindex' },
            { key: 'Content-Security-Policy', value: NON_HTML_CSP },
          ],
        },
      ];
    },
  };
}
