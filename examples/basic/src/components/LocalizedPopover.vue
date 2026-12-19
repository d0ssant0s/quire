<script setup lang="ts">
import type { QuireLabels } from '@d0ssant0s/quire';
import Popover from '@d0ssant0s/quire/vue/Popover.vue';

defineProps<{ labels: QuireLabels }>();
</script>

<template>
  <Popover label="Mehr über Komponenten" :labels="labels">
    <template #trigger>
      <button type="button" class="cursor-pointer rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-medium hover:bg-subtle">Weitere Seiten</button>
    </template>
    <a class="text-accent underline" href="/shell/">Seitenaufbau</a>
  </Popover>
</template>
