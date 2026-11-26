/** Inlined at the end of <body> so content in the first screen is revealed before React
 *  hydrates. Without it everything inside <Reveal> stays at opacity 0 until the bundle has
 *  loaded and run, which pushes the Largest Contentful Paint (often a Reveal'd photo or
 *  paragraph) out by the whole hydration time. The test is the one Reveal's observer uses
 *  (visible, minus a 40px bottom margin); the CSS transition still plays, so the entrance
 *  looks the same, it just starts at first paint. Everything lower down is left to the
 *  observer. */
export const REVEAL_BOOTSTRAP = `(function(){var h=window.innerHeight-40,e=document.querySelectorAll('[data-reveal]');for(var i=0;i<e.length;i++){var r=e[i].getBoundingClientRect();if(r.top<h&&r.bottom>0)e[i].setAttribute('data-revealed','')}})()`;
