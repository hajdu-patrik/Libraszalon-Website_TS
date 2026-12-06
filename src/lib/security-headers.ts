export type HttpHeader = {
  key: string;
  value: string;
};

/** Security headers shared by next.config.ts (HTML & static routes) and src/proxy.ts
 *  (content-negotiated Markdown responses). `browsing-topics` is deliberately omitted:
 *  Chromium removed the Topics API and logs a console warning when it is listed. */
export const BASE_SECURITY_HEADERS: readonly HttpHeader[] = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  },
];

export const NON_HTML_CSP = "default-src 'none'; frame-ancestors 'none'";

/** RFC 8288 Link header emitted on the homepage for automated agent discovery. */
export const HOME_LINK_HEADER = [
  '</.well-known/agent-skills/index.json>; rel="describedby"; type="application/json"',
  '</llms.txt>; rel="describedby"; type="text/plain"',
  '</llms-full.txt>; rel="describedby"; type="text/plain"',
  '</sitemap.xml>; rel="sitemap"; type="application/xml"',
].join(', ');

export function buildHtmlCsp(isDev: boolean): string {
  const isPreview = process.env.VERCEL_ENV === 'preview';
  const scriptSrc = ["'self'", "'unsafe-inline'"];
  const connectSrc = ["'self'"];
  const frameSrc = ['https://maps.google.com', 'https://www.google.com'];

  if (isDev) {
    scriptSrc.push("'unsafe-eval'");
    connectSrc.push('ws:', 'wss:');
  }
  if (isPreview) {
    scriptSrc.push('https://vercel.live');
    connectSrc.push('https://vercel.live', 'wss://ws-us3.pusher.com');
    frameSrc.push('https://vercel.live');
  }

  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self'",
    "frame-ancestors 'self'",
    `frame-src ${frameSrc.join(' ')}`,
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src ${connectSrc.join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    `script-src ${scriptSrc.join(' ')}`,
    'upgrade-insecure-requests',
  ].join('; ');
}
