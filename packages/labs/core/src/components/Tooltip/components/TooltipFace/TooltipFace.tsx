import { cn } from '@ValenceLabs/core/functions/cn';
import { Kbd } from '@ValenceLabs/core/components/Kbd/Kbd';
import type { TooltipWords } from '@ValenceLabs/core/components/Tooltip/Tooltip.types';

/** What a tooltip says: its name, then keys or a line of detail past a hairline. */
const TooltipFace = ({ label, detail, keys }: TooltipWords) => (
  <span
    className={cn(
      'flex',
      detail !== undefined || keys !== undefined ? 'flex-col gap-1.5' : 'gap-2',
      detail === undefined ? 'items-center' : 'items-stretch',
    )}
    data-stacked={detail !== undefined || keys !== undefined || undefined}
  >
    <span>{label}</span>
    {detail === undefined ? null : (
      <>
        <span
          className="h-px bg-[color-mix(in_oklab,var(--color-surface)_25%,transparent)]"
          aria-hidden="true"
        />
        <span className="font-normal whitespace-pre-line opacity-80 [overflow-wrap:anywhere]">
          {detail}
        </span>
      </>
    )}
    {keys === undefined || detail !== undefined ? null : <Kbd keys={keys} size="sm" />}
  </span>
);
TooltipFace.displayName = 'TooltipFace';

export { TooltipFace };
