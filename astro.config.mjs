import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

function buildProjectRedirects() {
  const baseDir = fileURLToPath(new URL('./src/pages/projects', import.meta.url));
  const map = {};

  function walk(dir) {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) {
        walk(full);
      } else if (name.endsWith('.astro')) {
        const rel = relative(baseDir, full)
          .replace(/\\/g, '/')
          .replace(/(?:^|\/)index\.astro$/, '')
          .replace(/\.astro$/, '');
        const suffix = rel ? `/${rel}` : '';
        map[`/learn/projects${suffix}`] = `/projects${suffix}`;
      }
    }
  }

  walk(baseDir);
  return map;
}

export default defineConfig({
  site: 'https://pargame.github.io',
  base: '/',
  redirects: {
    ...buildProjectRedirects(),
    '/learn/projects/metal-cube': '/projects/rotating-cube-3d',
    '/learn/projects/metal-cube/architecture': '/projects/rotating-cube-3d/portfolio',
    '/posts/small-company-ai-automation-5days': '/projects/work-automation/retrospective',
    '/learn/labs/project': '/projects',
    '/learn/labs/project/fungal-space-conquest': '/projects/fungal-space-conquest',
    '/learn/labs/project/waxppu-dungeon': '/projects/waxppu-dungeon',
  },
  integrations: [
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
