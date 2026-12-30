import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://zaeemforge-chi.vercel.app',
  trailingSlash: 'never',
  build: { format: 'directory', inlineStylesheets: 'always' },
});
