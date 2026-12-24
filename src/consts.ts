export const SITE_NAME = "Pargame's DevLog";
export const SITE_DESCRIPTION = "Pargame's engineering blog & learning hub";

export const NAV_ITEMS = [
  { href: '/projects', label: 'Projects' },
  { href: '/learn', label: 'Study Notes' },
  { href: '/posts', label: 'Posts' },
] as const;

export const GITHUB_URL = 'https://github.com/pargame';

// 코드 색. 마크다운(astro.config.mjs)과 CodeBlock 부품이 함께 쓴다.
export const codeThemes = { light: 'github-light-default', dark: 'github-dark-default' } as const;
