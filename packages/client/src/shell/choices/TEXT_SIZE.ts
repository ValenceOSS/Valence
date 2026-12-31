import type { StoredChoice } from "@ValenceClient/shell/choices/StoredChoice";

const TEXT_SIZE = {
  key: "valence.textSize",
  values: ["default", "small", "large"],
  fallback: "default",
} as const satisfies StoredChoice<"default" | "small" | "large">;

export { TEXT_SIZE };
