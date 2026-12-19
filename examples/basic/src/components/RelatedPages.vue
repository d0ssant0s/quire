<script setup lang="ts">
import Popover from '@d0ssant0s/quire/vue/Popover.vue';
</script>

<template>
  <Popover label="More about components">
    <template #trigger>
      <button type="button" class="cursor-pointer rounded-md border border-line bg-surface px-3 py-2 text-sm font-medium hover:bg-subtle">Related pages</button>
    </template>
    <div class="grid gap-2">
      <a class="text-accent underline" href="/shell/">Page shell</a>
      <a class="text-accent underline" href="/reading/">Reading components</a>
    </div>
  </Popover>
</template>
