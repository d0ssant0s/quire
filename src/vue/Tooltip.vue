<script setup lang="ts">
// A short hint for one focusable control, shown while the pointer rests on it
// or the keyboard focuses it. Reka's tooltip places the bubble, keeps it open
// while the pointer crosses from the control onto it, and closes it on
// Escape. The control keeps its own name and descriptions: quire adds the
// hint's id to the control's `aria-describedby`, pointing at a hidden copy of
// the text that is there from the server render on, so a screen reader hears
// the hint once, whether or not the bubble shows. The bubble itself is hidden
// from assistive technology and holds only text, so it takes no focus.
import { TooltipContent, TooltipPortal, TooltipProvider, TooltipRoot, TooltipTrigger } from 'reka-ui';
import { cloneVNode, Comment, Fragment, ref, Text, useId, useSlots, type VNode } from 'vue';

defineOptions({ inheritAttrs: false });

defineProps<{
  /** The hint, in the site's language: a short sentence that adds to the control's name. */
  text: string;
}>();

defineSlots<{
  /** One focusable element, such as a `button`, with a name of its own. */
  default(): unknown;
}>();

const slots = useSlots();
const id = `quire-tooltip-${useId()}`;
const open = ref(false);
// Escape, or pressing the control, dismisses the hint until focus leaves the
// control or the pointer leaves it, so it does not come straight back.
const dismissed = ref(false);
const overControl = ref(false);
const overHint = ref(false);
let control: HTMLElement | null = null;

const mouse = (event: PointerEvent) => event.pointerType !== 'touch';

// The site's control, with the hint added to its descriptions and the
// listeners that tell quire where the pointer and focus are.
function described(): VNode[] | VNode {
  const nodes = flatten(slots.default?.() ?? []);
  const first = nodes.find((node) => node.type !== Comment && !(node.type === Text && !String(node.children).trim()));
  if (!first || first.type === Text) return nodes;
  const own = first.props?.['aria-describedby'];
  return cloneVNode(first, {
    'aria-describedby': [own, id].filter(Boolean).join(' '),
    onPointerenter: (event: PointerEvent) => {
      if (mouse(event)) overControl.value = true;
    },
    onPointerleave: () => {
      overControl.value = false;
      dismissed.value = false;
    },
    // Capture, so a press counts before Reka asks to close the hint.
    onPointerdownCapture: () => {
      dismissed.value = true;
    },
    onFocus: (event: FocusEvent) => {
      control = event.currentTarget as HTMLElement;
    },
    onBlur: () => {
      dismissed.value = false;
    },
  });
}

function flatten(nodes: VNode[]): VNode[] {
  return nodes.flatMap((node) => (node.type === Fragment && Array.isArray(node.children) ? flatten(node.children as VNode[]) : [node]));
}

// Reka asks to open on hover and keyboard focus, and to close on leaving, blur,
// a press, Escape, a click elsewhere or another hint opening. A request to close
// waits while the pointer is still over the control or the hint, or the
// control still has keyboard focus, unless the reader dismissed the hint.
function change(next: boolean) {
  if (next) {
    if (!dismissed.value) open.value = true;
    return;
  }
  const focused = control !== null && control === document.activeElement && control.matches(':focus-visible');
  if (!dismissed.value && (overControl.value || overHint.value || focused)) return;
  open.value = false;
}

function escaped() {
  dismissed.value = true;
}
</script>

<template>
  <TooltipProvider :delay-duration="300" ignore-non-keyboard-focus>
    <TooltipRoot :open="open" @update:open="change">
      <TooltipTrigger as-child>
        <component :is="described()" />
      </TooltipTrigger>
      <span :id="id" hidden>{{ text }}</span>
      <TooltipPortal>
        <TooltipContent
          v-bind="$attrs"
          aria-hidden="true"
          side="top"
          :side-offset="6"
          :collision-padding="8"
          data-quire-tooltip
          class="pointer-events-auto z-[60] max-w-[min(20rem,calc(100vw-1rem))] rounded-md bg-fg px-2.5 py-1.5 text-sm leading-snug text-bg [overflow-wrap:anywhere] shadow-md select-none"
          @escape-key-down="escaped"
          @pointerenter="(event: PointerEvent) => { if (mouse(event)) overHint = true; }"
          @pointerleave="overHint = false"
        >
          {{ text }}
        </TooltipContent>
      </TooltipPortal>
    </TooltipRoot>
  </TooltipProvider>
</template>
