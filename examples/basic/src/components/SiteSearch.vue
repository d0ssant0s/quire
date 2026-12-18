<script setup lang="ts">
// The site's search: quire's Search over the site's Pagefind index, with one
// filter per navigation group. `npm run build` writes the index beside the
// pages; under `astro dev` the dev-search integration in astro.config.mjs
// serves one built from the pages the development server renders. A function
// cannot cross an Astro island boundary, so pages hydrate this wrapper, which
// passes the source on.
import Search from '@d0ssant0s/quire/vue/Search.vue';
import { pagefindSource, type QuireLabels } from '@d0ssant0s/quire/search';

defineProps<{ labels?: QuireLabels }>();

const source = pagefindSource('/pagefind/', { filter: 'section' });
</script>

<template>
  <Search :source="source" :labels="labels" :shortcuts="['mod+k', '/']" />
</template>
