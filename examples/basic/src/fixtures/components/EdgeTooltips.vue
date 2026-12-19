<script setup lang="ts">
// Tooltips for `npm run check:browser` and `check:cross-browser`: buttons at
// the left and right edges and at the top of the page with a long German
// hint, so a check sees the bubble wrap inside a phone's screen; a link; and
// a counter for each activation, so a check sees a press the hint took.
import Tooltip from '@d0ssant0s/quire/vue/Tooltip.vue';
import { ref } from 'vue';

const long = 'Kopiert den vollständigen Installationsbefehl einschließlich des Versionsbereichs und der Repository-Adresse in die Zwischenablage, damit Sie ihn im Terminal einfügen können.';
const presses = ref(0);
</script>

<template>
  <div class="fixed top-0 right-0 left-0 z-50 flex justify-between bg-bg p-1">
    <Tooltip :text="long">
      <button type="button" class="border border-line px-2" data-edge="left" @click="presses += 1">Links</button>
    </Tooltip>
    <Tooltip :text="long">
      <button type="button" class="border border-line px-2" data-edge="right" @click="presses += 1">Rechts</button>
    </Tooltip>
  </div>
  <p class="mt-16">Presses: <output data-presses>{{ presses }}</output>.</p>
  <p>
    <Tooltip text="Opens the page about quire's tokens.">
      <a href="#tokens" data-edge="link">Tokens</a>
    </Tooltip>
  </p>
</template>
