import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import mdx from '@mdx-js/rollup';
import remarkGfm from 'remark-gfm';
import { apiData } from './scripts/apiData';
import { demoSource } from './scripts/demoSource';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  server: { fs: { allow: ['../..'] } },
  preview: { allowedHosts: true },
  plugins: [
    apiData(),
    demoSource(),
    { enforce: 'pre', ...mdx({ remarkPlugins: [remarkGfm], providerImportSource: undefined }) },
    react({ include: /\.(mdx|tsx?)$/ }),
    tailwindcss(),
  ],
});
