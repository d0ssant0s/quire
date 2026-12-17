// @ts-check
import { defineConfig } from 'astro/config';
import quire from '@d0ssant0s/quire';
import mermaid from '@d0ssant0s/quire/mermaid';

export default defineConfig({
  integrations: [quire({ vue: true }), mermaid({ browser: true })],
});
