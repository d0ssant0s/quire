<script setup lang="ts">
// The site's term marking: a button in the page marked `data-term="<anchor>"`
// opens that entry in quire's definition dialog. The buttons are the page's own
// HTML, outside this island, which listens for their clicks; the entries are
// plain data, so they cross the island boundary as a prop.
import GlossaryDefinition from '@d0ssant0s/quire/vue/GlossaryDefinition.vue';
import type { GlossaryEntry } from '@d0ssant0s/quire';
import { onBeforeUnmount, onMounted, shallowRef } from 'vue';

const props = defineProps<{ entries: GlossaryEntry[]; url: string }>();
const entry = shallowRef<GlossaryEntry | null>(null);

function open(event: MouseEvent) {
  const button = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-term]') : null;
  const chosen = button && props.entries.find((item) => item.anchor === button.dataset.term);
  if (chosen) entry.value = chosen;
}
onMounted(() => document.addEventListener('click', open));
onBeforeUnmount(() => document.removeEventListener('click', open));
</script>

<template>
  <GlossaryDefinition :entry="entry" :url="url" @close="entry = null" />
</template>
