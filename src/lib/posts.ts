import type { Tone } from '../data/projects';

export interface PostMeta {
  url: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  readTime?: string;
  /** 표지 바탕색과 크게 쓰는 글자 */
  cover: { tone: Tone; text: string };
}

interface PostModule {
  frontmatter: Omit<PostMeta, 'url'>;
}

const modules = import.meta.glob<PostModule>('../pages/posts/*.mdx', { eager: true });

export const posts: PostMeta[] = Object.entries(modules)
  .map(([path, mod]) => ({
    ...mod.frontmatter,
    tags: mod.frontmatter.tags ?? [],
    url: `/posts/${path.split('/').pop()!.replace(/\.mdx$/, '')}`,
  }))
  .sort((a, b) => b.date.localeCompare(a.date));

