import fonts from '@/lib/fonts.manifest.json';

/** The latin files of the first screen's faces (headings and body), preloaded from
 *  layout.tsx so the text paints in them and the swap cannot shift the layout. */
export const FONT_PRELOADS: readonly string[] = fonts.preload;

/** Inlined at the end of <body>: adds the below-the-fold faces (Caveat) once the page has
 *  loaded, so they never compete with the first photo for bandwidth on a slow connection.
 *  Their text shows in the metric-matched fallback until then (fonts.css). Without JS, or
 *  without the Font Loading API, that fallback simply stays. */
export const FONT_BOOTSTRAP = `(function(){var f=${JSON.stringify(
  fonts.deferred.map(({ family, url, weight, unicodeRange }) => [family, url, weight, unicodeRange]),
)};function l(){if(!window.FontFace||!document.fonts)return;f.forEach(function(d){var o=new FontFace(d[0],'url('+d[1]+') format("woff2")',{weight:d[2],unicodeRange:d[3],display:'swap'});document.fonts.add(o);o.load().catch(function(){})})}if(document.readyState==='complete')l();else window.addEventListener('load',l,{once:true})})()`;
