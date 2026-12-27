import { defineConfig } from 'astro/config';

// Set when building for a public address: SITE_URL=https://example.com BASE_PATH=/daymark npm run build
// SITE_URL turns on canonical links and the preview image shown when a link is shared.
const base = `/${(process.env.BASE_PATH || '').replace(/^\/|\/$/g, '')}`;
const at = path => `${base.replace(/\/$/, '')}${path}`;

export default defineConfig({
  site: process.env.SITE_URL || undefined,
  base,
  // Pages from 0.3 and earlier.
  redirects: { '/chat': at('/log/'), '/mail': at('/dashboard/'), '/meetings': at('/timeline/'), '/activity': at('/log/') },
  // Code in the build docs follows the color mode.
  markdown: { shikiConfig: { themes: { light: 'github-light-default', dark: 'github-dark-default' }, defaultColor: 'light-dark()' } },
  devToolbar: { enabled: false },
});
