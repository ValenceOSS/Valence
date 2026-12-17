import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import mdx from '@mdx-js/rollup';
import remarkGfm from 'remark-gfm';
import { apiData } from './scripts/apiData';
import { demoSource } from './scripts/demoSource';

const CORE = new URL('../../packages/core/src', import.meta.url).pathname;

export default defineConfig({
  resolve: { alias: { '@ValenceCore': CORE } },
  server: { fs: { allow: ['.', CORE] } },
  plugins: [apiData(), demoSource(), { enforce: 'pre', ...mdx({ remarkPlugins: [remarkGfm], providerImportSource: undefined }) }, react({ include: /\.(mdx|tsx?)$/ }), tailwindcss()],
});
