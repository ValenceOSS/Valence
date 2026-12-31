import type { Plugin } from "vite";
import { labApi } from "@ValenceLabsScripts/labApi";

const ID = "virtual:lab-api";

/** Serves every lab family's API as the virtual:lab-api module, reading it afresh when a lab package changes. */
const apiData = (): Plugin => ({
  name: "lab-api-data",
  resolveId: (id) => (id === ID ? `\0${ID}` : null),
  load(id) {
    if (id !== `\0${ID}`) return null;
    return `export const API = ${JSON.stringify(labApi())};`;
  },
  handleHotUpdate({ file, server }) {
    if (!file.includes("/packages/labs/")) return;
    const mod = server.moduleGraph.getModuleById(`\0${ID}`);
    if (mod) server.moduleGraph.invalidateModule(mod);
  },
});

export { apiData };
