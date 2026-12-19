<script setup lang="ts">
// A form dialog for `npm run check:browser` and `check:cross-browser`: a
// single-line field, so Enter submits, and a body far taller than a phone.
// The page counts submits and closes, so a check sees a dismissal that also
// submitted, or a close reported twice.
import Dialog from '@d0ssant0s/quire/vue/Dialog.vue';
import { ref } from 'vue';

const open = ref(false);
const submits = ref(0);
const closes = ref(0);

function changed(value: boolean) {
  if (!value) closes.value += 1;
}
</script>

<template>
  <p class="mt-4">
    Submits: <output data-submits>{{ submits }}</output>. Closes: <output data-closes>{{ closes }}</output>.
  </p>
  <Dialog v-model:open="open" title="Long form" form data-long-dialog @update:open="changed" @submit="submits += 1">
    <template #trigger>
      <button type="button" class="cursor-pointer underline" data-long-trigger>Open the long form</button>
    </template>
    <label for="long-name">Name</label>
    <input id="long-name" type="text" name="name" class="block border border-line" data-long-field />
    <p v-for="index in 40" :key="index">Paragraph {{ index }} of a body that outgrows the dialog.</p>
    <template #actions="{ close }">
      <button type="button" @click="close">Cancel</button>
      <button type="submit">Send</button>
    </template>
  </Dialog>
</template>
