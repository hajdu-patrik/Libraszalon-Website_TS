import { NextResponse, type NextRequest } from 'next/server';
import { renderMarkdownPage } from '@/lib/markdown';
import { wantsMarkdown } from '@/lib/markdown-negotiation';
import { BASE_SECURITY_HEADERS, HOME_LINK_HEADER, NON_HTML_CSP } from '@/lib/security-headers';
import { absoluteUrl } from '@/lib/seo';

/** Next.js 16 Proxy: serves token-efficient Markdown (including true HTTP 404 Markdown)
 *  when an AI agent explicitly sends `Accept: text/markdown`, while letting regular browser
 *  requests pass straight through to the statically prerendered HTML pages. */
export function proxy(request: NextRequest) {
  if (!wantsMarkdown(request.method, request.headers.get('accept'))) {
    const response = NextResponse.next();
    response.headers.append('Vary', 'Accept');
    return response;
  }

  const result = renderMarkdownPage(request.nextUrl.pathname);
  const headers = new Headers();

  for (const { key, value } of BASE_SECURITY_HEADERS) {
    headers.set(key, value);
  }
  headers.set('Content-Security-Policy', NON_HTML_CSP);
  headers.set('Content-Type', 'text/markdown; charset=utf-8');
  headers.set('Vary', 'Accept');
  headers.set('X-Robots-Tag', 'noindex');

  if (result.status === 200) {
    headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
    headers.set(
      'Link',
      result.canonicalPath === '/'
        ? HOME_LINK_HEADER
        : `<${absoluteUrl(result.canonicalPath)}>; rel="canonical"`,
    );
  } else {
    headers.set('Cache-Control', 'no-store');
  }

  return new NextResponse(request.method === 'HEAD' ? null : result.body, {
    status: result.status,
    headers,
  });
}

export const config = {
  // Exclude only known static/internal endpoints so nonexistent dotted paths (e.g. /missing.html)
  // still receive a true HTTP 404 Markdown body when Accept: text/markdown is sent.
  matcher: [
    '/((?!_next/|_vercel/|images/|og/|fonts/|\\.well-known/|favicon\\.ico$|icon\\.png$|apple-icon\\.png$|icon-192\\.png$|icon-512\\.png$|manifest\\.webmanifest$|robots\\.txt$|sitemap\\.xml$|llms\\.txt$|llms-full\\.txt$).*)',
  ],
};
