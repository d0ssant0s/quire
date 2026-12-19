<script setup lang="ts">
// A dialog for `npm run check:browser` and `check:cross-browser`, between
// buttons of the page behind it. Its only field marked autofocus is disabled,
// so opening must focus Close and Tab must stay inside. It carries the site's
// own `id`, which the trigger's `aria-controls` must name, and its own
// `aria-describedby` without a `description`. A second button opens it
// through `v-model:open`, and focus must return there.
import Dialog from '@d0ssant0s/quire/vue/Dialog.vue';
import { ref } from 'vue';

const open = ref(false);
</script>

<template>
  <div class="mt-4 flex flex-wrap gap-2">
    <button type="button" data-before-dialog>A button before</button>
    <Dialog id="disabled-field-dialog" v-model:open="open" title="Disabled field" aria-describedby="disabled-field-note">
      <template #trigger>
        <button type="button" data-disabled-trigger>Open the dialog with a disabled field</button>
      </template>
      <p id="disabled-field-note">The only field marked autofocus is disabled.</p>
      <label for="disabled-field">Unavailable</label>
      <input id="disabled-field" type="text" autofocus disabled class="block border border-line" />
      <template #actions="{ close }">
        <button type="button" @click="close">Done</button>
      </template>
    </Dialog>
    <button type="button" data-open-elsewhere @click="open = true">Open it from elsewhere</button>
  </div>
</template>
