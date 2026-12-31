import type { Plugin } from "vite";
import { withSource } from "@ValenceLabsScripts/withSource";

/** Hands each lab page's Demos their own source as they are built. */
const demoSource = (): Plugin => ({
  name: "lab-demo-source",
  enforce: "pre",
  transform(code, id) {
    if (!/\/src\/pages\/[^/]+\.tsx$/.test(id) || !code.includes("<Demo")) return null;
    return { code: withSource(code), map: null };
  },
});

export { demoSource };
