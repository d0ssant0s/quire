<script setup lang="ts">
import { PopoverClose, PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger, Slot } from 'reka-ui';
import { computed, useTemplateRef } from 'vue';
import { popoverLabels, resolve, type QuireLabels } from '../labels';

defineOptions({ inheritAttrs: false });

const props = defineProps<{
  /** The panel's accessible name, independent of the trigger's text. */
  label: string;
  /** The site's translation of Close. */
  labels?: QuireLabels;
}>();

const open = defineModel<boolean>('open', { default: false });
defineSlots<{
  /** One button that opens the panel and anchors it. */
  trigger(): unknown;
  /** The site's links and controls. */
  default(props: { close: () => void }): unknown;
}>();

const trigger = useTemplateRef('trigger');
const text = computed(() => resolve(popoverLabels, props.labels?.popover));

function close() {
  open.value = false;
}

// Reka loops Tab even in a non-modal popover. Keep Tab inside the body
// native. From the last button, let the browser advance from the trigger
// instead of the portal at the end of the document.
function tabOut() {
  trigger.value?.$el.focus({ preventScroll: true });
  close();
}
</script>

<template>
  <PopoverRoot v-model:open="open">
    <PopoverTrigger ref="trigger" as-child>
      <Slot v-bind="open && $attrs.id ? { 'aria-controls': $attrs.id } : {}">
        <slot name="trigger" />
      </Slot>
    </PopoverTrigger>
    <PopoverPortal>
      <PopoverContent as-child :side-offset="6" :collision-padding="8">
        <div
          tabindex="0"
          @keydown.shift.tab.self.prevent="close"
          :aria-labelledby="undefined"
          :aria-label="label"
          v-bind="$attrs"
          data-quire-popover
          class="z-50 max-h-(--reka-popover-content-available-height) w-80 max-w-(--reka-popover-content-available-width) overflow-auto rounded-card border border-line bg-surface p-4 text-sm leading-relaxed text-fg shadow-lg [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-accent"
        >
          <div class="flex items-start gap-3" @keydown.tab.stop>
            <div class="min-w-0 flex-1">
              <slot :close="close" />
            </div>
            <PopoverClose
              :aria-label="text.close"
              :title="text.close"
              @keydown.tab.exact="tabOut"
              class="-mt-1 -mr-1 flex size-8 flex-none cursor-pointer items-center justify-center rounded-md text-muted hover:bg-subtle hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
            </PopoverClose>
          </div>
        </div>
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>
