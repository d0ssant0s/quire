// How Tabs turns the panels its TabItems rendered into tab panels. Each
// TabItem leaves a marker carrying its label; Tabs reads the labels, gives
// each panel its id, role and link to its tab, and marks the first as
// selected. A nested set has already replaced its own markers by the time
// its parent renders, so a set only ever sees its own.

const marker = /<div class="quire-tab-panel" data-quire-tab-pending="([^"]*)">/g;

const unescape = (text: string) =>
  text
    .replace(/&(?:quot|#34|#x22);/g, '"')
    .replace(/&(?:#39|#x27|apos);/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Ids need only be unique within a page; a count across every render is.
let sets = 0;

/** A new set's id prefix, and its panels with their labels. */
export function tabPanels(html: string): { id: string; labels: string[]; html: string } {
  const id = `quire-tabs-${++sets}`;
  const labels: string[] = [];
  const panels = html.replace(marker, (_, escaped: string) => {
    const index = labels.push(unescape(escaped)) - 1;
    const selected = index === 0 ? ' data-selected' : '';
    return `<div class="quire-tab-panel" role="tabpanel" id="${id}-panel-${index}" aria-labelledby="${id}-tab-${index}" tabindex="0" data-label="${escape(labels[index])}"${selected}>`;
  });
  return { id, labels, html: panels };
}
