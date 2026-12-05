export interface PostMeta {
  url: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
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

export const latestPost = posts[0];
