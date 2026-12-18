<script setup lang="ts">
// The localized page's wrapper around GlossaryDefinition: a button stands in
// for a term marked in prose, and the dialog takes the page's labels.
import GlossaryDefinition from '@d0ssant0s/quire/vue/GlossaryDefinition.vue';
import type { GlossaryEntry, QuireLabels } from '@d0ssant0s/quire';
import { shallowRef } from 'vue';

defineProps<{ labels: QuireLabels }>();

const alpha: GlossaryEntry = { term: 'Alpha', anchor: 'begriff-alpha', definition: 'Der <em>erste</em> Begriff.', avoid: 'erster Buchstabe' };
const entry = shallowRef<GlossaryEntry | null>(null);
</script>

<template>
  <p class="mt-4"><button type="button" class="cursor-pointer underline" data-define="begriff-alpha" @click="entry = alpha">Alpha</button></p>
  <GlossaryDefinition :entry="entry" url="/localized/" :labels="labels" @close="entry = null" />
</template>
