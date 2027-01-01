import type { AFaceChoice } from "@ValenceMobile/components/AFaceEditor/AFaceEditor.types";

type KeepingAFace = {
  keepFace: (profileId: string, choice: AFaceChoice) => Promise<boolean>;
  picked: string | null;
  isSending: boolean;
};

export type { KeepingAFace };
