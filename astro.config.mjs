import { defineConfig } from 'astro/config';

export default defineConfig({
  // Pages from 0.3 and earlier.
  redirects: { '/chat': '/log/', '/mail': '/dashboard/', '/meetings': '/timeline/', '/activity': '/log/' },
  devToolbar: { enabled: false },
});
