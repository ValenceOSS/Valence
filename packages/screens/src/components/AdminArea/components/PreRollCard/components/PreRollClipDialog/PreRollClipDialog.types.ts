import type { PreRollClip } from "@ValenceContracts/schemas/PreRoll";
import type { PreRollRule } from "@ValenceContracts/schemas/PreRollRule";

type PreRollClipDialogProps = {
  clip: PreRollClip;
  rule: PreRollRule;
  onClose: () => void;
  onSave: (rule: PreRollRule) => Promise<boolean>;
};

export type { PreRollClipDialogProps };
