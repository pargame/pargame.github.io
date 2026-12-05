import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';

// https://astro.build/config
export default defineConfig({
  site: 'https://pargame.github.io',
  base: '/',
  redirects: {
    '/learn/projects/metal-cube': '/learn/projects/rotating-cube-3d',
    '/learn/projects/metal-cube/architecture': '/learn/projects/rotating-cube-3d/portfolio',
    '/learn/labs/project': '/learn/projects',
    '/learn/labs/project/fungal-space-conquest': '/learn/projects/fungal-space-conquest',
    '/learn/labs/project/waxppu-dungeon': '/learn/projects/waxppu-dungeon',
  },
  integrations: [
    react(),
    mdx()
  ],
  markdown: {
    shikiConfig: {
      themes: {
        dark: 'tokyo-night',
        light: 'github-light'
      },
      wrap: false
    }
  }
});
