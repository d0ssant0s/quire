<script setup lang="ts">
// The site's note and the two dialogs that change it: a form that edits it and
// a confirmation that resets it. quire's Dialog opens and closes; the draft,
// saving and cancelling are this component's.
import Dialog from '@d0ssant0s/quire/vue/Dialog.vue';
import { ref } from 'vue';

const original = 'Check the token names before the release.';
const note = ref(original);
const draft = ref('');
const editing = ref(false);

// Each opening starts from the saved note, so Cancel, Close and Escape discard the draft.
function edit(open: boolean) {
  if (open) draft.value = note.value;
  editing.value = open;
}

function save() {
  note.value = draft.value;
  editing.value = false;
}

const button = 'cursor-pointer rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-medium text-fg hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
const primary = 'cursor-pointer rounded-md border border-accent bg-accent px-3 py-1.5 text-sm font-medium text-bg hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
</script>

<template>
  <div class="my-5 rounded-card border border-line bg-surface p-4">
    <p class="m-0 text-xs tracking-wide text-muted uppercase">Note</p>
    <p class="mt-1 mb-3 [overflow-wrap:anywhere] whitespace-pre-line" data-note>{{ note }}</p>
    <div class="flex flex-wrap gap-2">
      <Dialog :open="editing" title="Edit note" description="Change the note on this page." form @update:open="edit" @submit="save">
        <template #trigger>
          <button type="button" :class="button" data-edit-note>Edit note</button>
        </template>
        <label class="block text-sm font-medium" for="note-text">Note</label>
        <textarea id="note-text" v-model="draft" autofocus required rows="4" class="mt-1 block w-full rounded-md border border-line bg-bg px-2.5 py-2 text-fg focus-visible:outline-2 focus-visible:outline-accent" />
        <template #actions="{ close }">
          <button type="button" :class="button" @click="close">Cancel</button>
          <button type="submit" :class="primary">Save</button>
        </template>
      </Dialog>
      <Dialog title="Reset the note?">
        <template #trigger>
          <button type="button" :class="button" data-reset-note>Reset note</button>
        </template>
        <p class="m-0">The note goes back to its original text. Your changes are lost.</p>
        <template #actions="{ close }">
          <button type="button" :class="button" @click="close">Cancel</button>
          <button type="button" :class="primary" @click="note = original; close()">Reset</button>
        </template>
      </Dialog>
    </div>
  </div>
</template>
