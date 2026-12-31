import type { StoredChoice } from "@ValenceClient/shell/choices/StoredChoice";

const ACCENT = {
  key: "valence.accent",
  values: ["default", "profile"],
  fallback: "default",
} as const satisfies StoredChoice<"default" | "profile">;

export { ACCENT };
