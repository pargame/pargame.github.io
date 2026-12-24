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

// 글의 틀(PostLayout)도 이 목록을 쓴다. 글과 서로 불러오므로 화면을 그릴 때 모은다.
export const getPosts = (): PostMeta[] => Object.entries(modules)
  .map(([path, mod]) => ({
    ...mod.frontmatter,
    tags: mod.frontmatter.tags ?? [],
    url: `/posts/${path.split('/').pop()!.replace(/\.mdx$/, '')}`,
  }))
  .sort((a, b) => b.date.localeCompare(a.date));

