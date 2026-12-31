import type { BadgeTone } from "@ValenceLabs/core/components/Badge/Badge.types";

type RequestsHealth = {
  label: string;
  tone: BadgeTone;
  detail: string;
  help?: string | null;
};

export type { RequestsHealth };
