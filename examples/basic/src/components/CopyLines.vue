<script setup lang="ts">
// Two lines a site writes, with copy buttons that quire's Tooltip explains:
// each button has its own name, and the hint says what it copies. Copying and
// the status after it are this component's.
import Tooltip from '@d0ssant0s/quire/vue/Tooltip.vue';
import { ref } from 'vue';

const line = "import Tooltip from '@d0ssant0s/quire/vue/Tooltip.vue';";
const config = 'quire({ vue: true })';
const status = ref('');

async function copy(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    status.value = `${what} copied.`;
  } catch {
    status.value = `Copy was blocked. Select the ${what.toLowerCase()} and copy it yourself.`;
  }
}

const button = 'cursor-pointer rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-medium text-fg hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
</script>

<template>
  <div class="my-5 rounded-card border border-line bg-surface p-4">
    <p class="m-0 font-mono text-sm [overflow-wrap:anywhere]">{{ line }}</p>
    <p class="mt-1 mb-0 font-mono text-sm [overflow-wrap:anywhere]">{{ config }}</p>
    <div class="mt-3 flex flex-wrap items-center gap-2">
      <Tooltip text="Copies the import line, to paste into the script of a Vue component.">
        <button type="button" :class="button" data-copy-import @click="copy(line, 'Import line')">Copy import line</button>
      </Tooltip>
      <Tooltip text="Copies the integration's option that turns on Vue.">
        <button type="button" :class="button" aria-describedby="copy-config-note" data-copy-config @click="copy(config, 'Option')">Copy Vue option</button>
      </Tooltip>
      <span id="copy-config-note" class="text-sm text-muted">Paste it into astro.config.mjs.</span>
    </div>
    <p class="mt-3 mb-0 min-h-[1lh] text-sm text-muted" role="status" data-copy-status>{{ status }}</p>
  </div>
</template>
