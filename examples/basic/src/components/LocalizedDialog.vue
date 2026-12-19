<script setup lang="ts">
// The localized page's dialog: the site writes the title, the text and the
// actions in German, and the page's labels name quire's Close button.
import Dialog from '@d0ssant0s/quire/vue/Dialog.vue';
import type { QuireLabels } from '@d0ssant0s/quire';

defineProps<{ labels: QuireLabels }>();

const button = 'cursor-pointer rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-medium text-fg hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
</script>

<template>
  <Dialog title="Über diese Seite" :labels="labels" data-localized-dialog>
    <template #trigger>
      <button type="button" :class="button" data-localized-dialog-trigger>Über diese Seite</button>
    </template>
    <p class="m-0">Titel, Text und Knöpfe schreibt die Website. Den Namen des Knopfs zum Schließen liefert das Objekt mit Bezeichnungen.</p>
    <template #actions="{ close }">
      <button type="button" :class="button" @click="close">Verstanden</button>
    </template>
  </Dialog>
</template>
