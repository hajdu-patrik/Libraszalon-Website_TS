/** Quality-aware RFC 9110 Accept negotiation for `text/markdown`.
 *  Returns true only on GET/HEAD when the client explicitly asks for `text/markdown`
 *  with a positive quality value that is not outranked by an explicit `text/html`. */
export function wantsMarkdown(method: string, accept: string | null): boolean {
  if ((method !== 'GET' && method !== 'HEAD') || !accept) return false;

  let markdownQ = -1;
  let htmlQ = -1;

  for (const rawPart of accept.split(',')) {
    const [rawType, ...params] = rawPart.trim().toLowerCase().split(';');
    const mediaType = rawType?.trim();
    if (mediaType !== 'text/markdown' && mediaType !== 'text/html') continue;

    const qParam = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
    const q = qParam === undefined ? 1 : Number.parseFloat(qParam.slice(2));
    if (Number.isNaN(q)) continue;

    if (mediaType === 'text/markdown') markdownQ = Math.max(markdownQ, q);
    if (mediaType === 'text/html') htmlQ = Math.max(htmlQ, q);
  }

  if (markdownQ <= 0) return false;
  return htmlQ < 0 || markdownQ >= htmlQ;
}
