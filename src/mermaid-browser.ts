// What `mermaid({ browser: true })` puts on every page: it loads the drawing
// code, and with it mermaid.js, only on a page holding a mermaid block that
// quire left to the browser.
const load = () => {
  if (document.querySelector('[data-quire-mermaid]')) void import('./mermaid-draw.ts').then((module) => module.drawAll());
};
load();
// A site with Astro's client router swaps pages without loading this again.
document.addEventListener('astro:page-load', load);
