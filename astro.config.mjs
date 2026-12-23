import { defineConfig } from 'astro/config';

export default defineConfig({
  trailingSlash: 'always',
  compressHTML: false,
  devToolbar: { enabled: false },
});
