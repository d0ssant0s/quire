<script setup lang="ts">
// A modal dialog whose content is the site's: a trigger, a title, a body and
// actions. Reka's dialog supplies the focus trap, hides the rest of the page
// from assistive technology, locks its scrolling and returns focus to the
// trigger. The header with the title and Close, and the actions, stay in view
// while the body scrolls, so a long body never pushes Close off a phone's
// screen. With `form` the dialog is a form: the site's submit button in the
// actions submits it, Enter in a field does too, and quire's own button never
// does. Saving and cancelling are the site's; quire only opens and closes.
import { DialogClose, DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogRoot, DialogTitle, DialogTrigger } from 'reka-ui';
import { computed } from 'vue';
import { dialogLabels, resolve, type QuireLabels } from '../labels';

defineOptions({ inheritAttrs: false });

const props = defineProps<{
  /** The dialog's title, which also names it for screen readers. */
  title: string;
  /** A sentence under the title that describes the dialog to screen readers too. */
  description?: string;
  /** Make the dialog a form, which emits `submit` instead of leaving the page. */
  form?: boolean;
  /** The site's text for the dialog, as docs/localization.md describes. */
  labels?: QuireLabels;
}>();

/** Whether the dialog is open; the trigger, Close, Escape and a click outside change it. */
const open = defineModel<boolean>('open', { default: false });

const emit = defineEmits<{
  /** The form was submitted; the page stays, and the site decides whether to close. */
  submit: [event: SubmitEvent];
}>();

defineSlots<{
  /** One element, such as a `button`, that opens the dialog and gets focus back when it closes. */
  trigger?(): unknown;
  /** The body, which scrolls when it is long. */
  default?(props: { close: () => void }): unknown;
  /** The buttons under the body, such as Cancel and Save. */
  actions?(props: { close: () => void }): unknown;
}>();

const text = computed(() => resolve(dialogLabels, props.labels?.dialog));

function close() {
  open.value = false;
}

// Reka focuses the first control, which is Close; a field marked `autofocus`
// takes focus instead, so a form opens ready to type in.
function opened(event: Event) {
  const field = event.target instanceof HTMLElement ? event.target.querySelector<HTMLElement>('[autofocus]') : null;
  if (!field) return;
  event.preventDefault();
  field.focus();
}

function submitted(event: Event) {
  if (!props.form || event.target !== event.currentTarget) return;
  event.preventDefault();
  emit('submit', event as SubmitEvent);
}
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogTrigger v-if="$slots.trigger" as-child>
      <slot name="trigger" />
    </DialogTrigger>
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-50 bg-black/45" data-quire-dialog-overlay />
      <DialogContent
        v-bind="{ ...$attrs, ...(description ? {} : { 'aria-describedby': undefined }) }"
        :as="form ? 'form' : 'div'"
        data-quire-dialog
        class="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[min(36rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-card border border-line bg-surface leading-relaxed text-fg shadow-xl"
        @open-auto-focus="opened"
        @submit="submitted"
      >
        <header class="flex flex-none items-start justify-between gap-4 border-b border-line px-5 pt-4 pb-3">
          <div class="min-w-0">
            <DialogTitle class="m-0 text-lg leading-snug font-semibold [overflow-wrap:anywhere]" data-quire-dialog-title>{{ title }}</DialogTitle>
            <DialogDescription v-if="description" class="mt-1 mb-0 text-sm text-muted [overflow-wrap:anywhere]" data-quire-dialog-description>{{ description }}</DialogDescription>
          </div>
          <DialogClose
            :aria-label="text.close"
            :title="text.close"
            data-quire-dialog-close
            class="-mr-1.5 flex size-8 flex-none cursor-pointer items-center justify-center rounded-md text-muted hover:bg-subtle hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
          </DialogClose>
        </header>
        <div v-if="$slots.default" class="min-h-0 flex-auto overflow-auto px-5 py-4 [overflow-wrap:anywhere]" data-quire-dialog-body>
          <slot :close="close" />
        </div>
        <footer v-if="$slots.actions" class="flex flex-none flex-wrap justify-end gap-2 border-t border-line px-5 py-3" data-quire-dialog-actions>
          <slot name="actions" :close="close" />
        </footer>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
