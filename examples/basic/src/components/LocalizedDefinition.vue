<script setup lang="ts">
// The localized page's wrapper around GlossaryDefinition: a button stands in
// for a term marked in prose, and the dialog takes the page's labels.
import GlossaryDefinition from '@d0ssant0s/quire/vue/GlossaryDefinition.vue';
import type { GlossaryEntry, QuireLabels } from '@d0ssant0s/quire';
import { shallowRef } from 'vue';

defineProps<{ labels: QuireLabels }>();

const hinweis: GlossaryEntry = { term: 'Hinweis', anchor: 'begriff-hinweis', definition: 'Ein <em>hervorgehobener</em> Absatz, etwa ein Tipp oder eine Warnung.', avoid: 'Infobox' };
const entry = shallowRef<GlossaryEntry | null>(null);
</script>

<template>
  <p class="mt-4 text-[15px]">Zum Beispiel: <button type="button" class="defined-term" data-define="begriff-hinweis" @click="entry = hinweis">Hinweis</button></p>
  <GlossaryDefinition :entry="entry" url="/localized/" :labels="labels" @close="entry = null" />
</template>
