import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import mdx from "@mdx-js/rollup";
import remarkGfm from "remark-gfm";
import { tsImport } from "tsx/esm/api";
import { z } from "zod";
import type { Plugin } from "vite";

const PluginSchema = z.custom<() => Plugin>((value) => typeof value === "function");

const { apiData } = z
  .object({ apiData: PluginSchema })
  .parse(await tsImport("@ValenceLabsScripts/apiData", import.meta.url));

const { demoSource } = z
  .object({ demoSource: PluginSchema })
  .parse(await tsImport("@ValenceLabsScripts/demoSource", import.meta.url));

export default defineConfig({
  resolve: { tsconfigPaths: true },
  server: { fs: { allow: ["../.."] } },
  preview: { allowedHosts: true },
  plugins: [
    apiData(),
    demoSource(),
    { enforce: "pre", ...mdx({ remarkPlugins: [remarkGfm], providerImportSource: undefined }) },
    react({ include: /\.(mdx|tsx?)$/ }),
    tailwindcss(),
  ],
});
