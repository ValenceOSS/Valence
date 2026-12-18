import { Kbd } from '@ValenceLabs/core/components/Kbd/Kbd';
import type { TooltipWords } from '@ValenceLabs/core/components/Tooltip/Tooltip.types';

/** What a tooltip says: its name, then keys or a line of detail past a hairline. */
const TooltipFace = ({ label, detail, keys }: TooltipWords) => (
  <span
    className="v-tooltip-face"
    data-stacked={detail !== undefined || keys !== undefined || undefined}
  >
    <span>{label}</span>
    {detail === undefined ? null : (
      <>
        <span className="v-tooltip-rule" aria-hidden="true" />
        <span className="v-tooltip-detail">{detail}</span>
      </>
    )}
    {keys === undefined || detail !== undefined ? null : (
      <Kbd keys={keys} size="sm" className="v-tooltip-keys" />
    )}
  </span>
);
TooltipFace.displayName = 'TooltipFace';

export { TooltipFace };
