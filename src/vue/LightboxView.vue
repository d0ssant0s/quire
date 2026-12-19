<script setup lang="ts">
// The island Lightbox.astro puts after the site's figure: the button that
// enlarges it and the enlarged view, a quire Dialog. The figure itself stays
// the static markup the page wrote, so it reads the same without script, and
// this island only reads it. The button shows once the figure holds an image
// or a drawing, which for a diagram mermaid.js draws can be after hydration.
// The view holds a copy of the image or drawing and the caption, never the
// figure itself, so the inline figure is untouched however often the view
// opens. The copy's ids get a suffix, and the references to them inside it
// with them, so a drawing's title, description and markers point at the copy
// and the page never holds an id twice. While the view is open, a figure
// drawn again, as mermaid.js does when the scheme changes, is copied again.
// Closing puts the page back where it was on opening, as described at toggle.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useId } from 'vue';
import Dialog from './Dialog.vue';
import { lightboxLabels, resolve, type QuireLabels } from '../labels';

const props = defineProps<{
  /** What the button calls the figure; by default a drawing is a diagram and anything else an image. */
  kind?: 'image' | 'diagram';
  /** The enlarged view's title; by default the image's alternative text or the diagram's title. */
  title?: string;
  /** The site's text for the button and the view, as docs/localization.md describes. */
  labels?: QuireLabels;
}>();

const text = computed(() => resolve(lightboxLabels, props.labels?.lightbox));
const dialogText = computed(() => ({ dialog: { close: text.value.close } }));
const suffix = `lightbox-${useId()}`;
const captionId = `quire-${suffix}-caption`;

const root = ref<HTMLElement>();
/** The image or drawing in the figure, once there is one. */
const media = shallowRef<HTMLImageElement | SVGSVGElement>();
const caption = shallowRef<HTMLElement>();
const open = ref(false);
const name = ref('');
let view: HTMLElement | undefined;
let observer: MutationObserver | undefined;

const diagram = computed(() => (props.kind ? props.kind === 'diagram' : media.value instanceof SVGSVGElement));

const figure = () => root.value?.closest<HTMLElement>('[data-quire-lightbox]') ?? undefined;
// Elements of quire's own controls, and the source a diagram shows as code, are not the figure.
const outside = (element: Element) => Boolean(element.closest('button, pre, details, [data-quire-lightbox-control]'));

function find(container: HTMLElement) {
  const found = [...container.querySelectorAll('img, svg')].find(
    (element) => !outside(element) && !element.parentElement?.closest('svg') && (element instanceof HTMLImageElement || element instanceof SVGSVGElement),
  );
  return found as HTMLImageElement | SVGSVGElement | undefined;
}

/** What the image or drawing is called: its alternative text, or the drawing's title. */
function nameOf(element: HTMLImageElement | SVGSVGElement): string {
  if (element instanceof HTMLImageElement) return element.alt.trim();
  const labelled = (element.getAttribute('aria-labelledby') ?? '')
    .split(/\s+/)
    .map((id) => (id ? document.getElementById(id)?.textContent?.trim() : ''))
    .filter(Boolean)
    .join(' ');
  return labelled || element.getAttribute('aria-label')?.trim() || element.querySelector(':scope > title')?.textContent?.trim() || '';
}

function update() {
  const container = figure();
  if (!container) return;
  media.value = find(container);
  caption.value = [...container.querySelectorAll<HTMLElement>('figcaption')].find((element) => !outside(element));
  name.value = props.title || (media.value && nameOf(media.value)) || (diagram.value ? text.value.diagram : text.value.image);
  if (open.value && view) fill(view);
}

const escapeId = (id: string) => id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Give every id in the copy the suffix, and every reference to one inside the copy with it. */
function isolate(copy: Element) {
  const ids = new Map<string, string>();
  for (const element of [copy, ...copy.querySelectorAll('[id]')]) {
    if (!element.id) continue;
    ids.set(element.id, `${element.id}-${suffix}`);
    element.id = `${element.id}-${suffix}`;
  }
  if (!ids.size) return;
  // `#id` in a url(), an href or a stylesheet, such as the one mermaid.js scopes to its drawing.
  const pattern = new RegExp(`#(${[...ids.keys()].sort((a, b) => b.length - a.length).map(escapeId).join('|')})(?![\\w-])`, 'g');
  const rename = (value: string) => value.replace(pattern, (_, id: string) => `#${ids.get(id)}`);
  for (const element of [copy, ...copy.querySelectorAll('*')]) {
    for (const attribute of [...element.attributes]) {
      if (attribute.name === 'aria-labelledby' || attribute.name === 'aria-describedby') {
        attribute.value = attribute.value.split(/\s+/).map((id) => ids.get(id) ?? id).join(' ');
      } else if (attribute.value.includes('#')) attribute.value = rename(attribute.value);
    }
    if (element.localName === 'style') element.textContent = rename(element.textContent ?? '');
  }
}

/** Put a copy of the image or drawing, and of the caption, in the view. */
function fill(target: HTMLElement) {
  const source = media.value;
  if (!source) return target.replaceChildren();
  const whole = source instanceof HTMLImageElement && source.parentElement instanceof HTMLPictureElement ? source.parentElement : source;
  const copy = whole.cloneNode(true) as Element;
  isolate(copy);
  const frame = document.createElement('div');
  // A drawing sits in the frame the reading styles give an inline diagram, which also paints it from the tokens.
  frame.className = source instanceof SVGSVGElement ? 'quire-lightbox-media quire-diagram' : 'quire-lightbox-media';
  frame.dataset.quireLightboxMedia = '';
  frame.append(copy);
  const enlarged = document.createElement('figure');
  enlarged.append(frame);
  if (caption.value) {
    const words = caption.value.cloneNode(true) as HTMLElement;
    isolate(words);
    words.id = captionId;
    enlarged.append(words);
  }
  target.replaceChildren(enlarged);
}

function setView(element: unknown) {
  if (!(element instanceof HTMLElement)) {
    view = undefined;
    return;
  }
  if (element === view) return;
  view = element;
  fill(element);
}

// Where the page was scrolled when the view opened. Dialog locks the page's
// scrolling, which removes a scrollbar that takes room, such as the 6px one
// the theme draws. WebKit measures width media queries without that
// scrollbar, so a page within its width under a breakpoint crosses it: at
// 1280px the contents disclosure above the article hides, and WebKit's
// scroll anchoring moves the page up with the article. On closing the
// disclosure returns but the page does not, so the reader would lose their
// place. Once the dialog is gone and the page scrolls again, the page goes
// back to where it was.
let position: { left: number; top: number } | undefined;

function toggle(value: boolean) {
  if (value) {
    update();
    position ??= { left: window.scrollX, top: window.scrollY };
  }
  open.value = value;
  if (!value && position) {
    const { left, top } = position;
    position = undefined;
    void nextTick(() => window.scrollTo({ left, top, behavior: 'instant' }));
  }
}

onMounted(() => {
  update();
  const container = figure();
  if (!container) return;
  // Changes to quire's own button and dialog are not the figure's.
  observer = new MutationObserver((records) => {
    if (records.some((record) => !(record.target instanceof Element && record.target.closest('[data-quire-lightbox-control]')))) update();
  });
  observer.observe(container, { childList: true, subtree: true, characterData: true });
});

onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <div ref="root" data-quire-lightbox-control class="-mt-1.5 mb-3.5 flex justify-end empty:hidden print:hidden">
    <Dialog
      v-if="media"
      :open="open"
      :title="name"
      :labels="dialogText"
      :aria-describedby="caption ? captionId : undefined"
      data-quire-lightbox-dialog
      @update:open="toggle"
    >
      <template #trigger>
        <button
          type="button"
          data-quire-lightbox-trigger
          class="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 py-1 text-sm leading-normal text-muted hover:bg-subtle hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5 9 7M2.5 13.5 7 9" />
          </svg>
          {{ diagram ? text.enlargeDiagram : text.enlargeImage }}
        </button>
      </template>
      <div :ref="setView" class="quire-prose quire-lightbox-view" data-quire-lightbox-view />
    </Dialog>
  </div>
</template>
