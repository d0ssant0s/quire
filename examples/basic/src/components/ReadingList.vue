<script setup lang="ts">
import Popover from '@d0ssant0s/quire/vue/Popover.vue';
import { ref } from 'vue';

const open = ref(false);
const saved = ref(false);
</script>

<template>
  <Popover id="reading-list" v-model:open="open" label="Save this page">
    <template #trigger>
      <button type="button" class="cursor-pointer rounded-md border border-line bg-surface px-3 py-2 text-sm font-medium hover:bg-subtle">Reading list</button>
    </template>
    <template #default="{ close }">
      <label class="flex items-center gap-2"><input v-model="saved" type="checkbox" /> Save for later</label>
      <button type="button" class="mt-3 cursor-pointer text-accent underline" @click="close">Done</button>
    </template>
  </Popover>
</template>
