import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Tooltip } from '@ValenceLabs/core/components/Tooltip/Tooltip';
import { TooltipGroup } from '@ValenceLabs/core/components/TooltipGroup/TooltipGroup';
import type { PaginationProps } from '@ValenceLabs/core/components/Pagination/Pagination.types';
import { cn } from '@ValenceLabs/core/functions/cn';

/** A dot for each page, the current one widened into a pill that can fill with how far through it you are. */
const PaginationDots = ({
  label,
  count,
  page,
  onPageChange,
  names,
  tone = 'page',
  progress,
  className,
}: PaginationProps) => (
  <TooltipGroup>
    <ul
      aria-label={label}
      className={cn(
        'm-0 flex list-none items-center gap-1.5 p-0',
        tone === 'overlay'
          ? '[--lit:var(--color-white)] [--rest-hover:var(--dots-overlay-rest-hover)] [--rest:var(--dots-overlay-rest)] [--track:var(--dots-overlay-track)]'
          : '[--lit:var(--color-text)] [--rest-hover:var(--color-muted)] [--rest:color-mix(in_oklab,var(--color-muted)_45%,transparent)] [--track:color-mix(in_oklab,var(--color-text)_25%,transparent)]',
        className,
      )}
      data-tone={tone}
    >
      {Array.from({ length: count }, (_, at) => {
        const name = names?.[at];
        const here = at === page;
        return (
          <li key={at} className="flex">
            <Tooltip label={name ?? ''} disabled={name === undefined}>
              <Button
                variant="plain"
                morph={false}
                className="group/dot flex cursor-pointer items-center rounded-[999px] px-0.5 py-2 focus-visible:[outline:2px_solid_var(--color-ring)] focus-visible:outline-offset-0"
                aria-label={name === undefined ? `Show page ${at + 1}` : `Show ${name}`}
                aria-current={here || undefined}
                data-here={here || undefined}
                data-filling={(here && progress !== undefined) || undefined}
                onClick={() => onPageChange(at)}
              >
                <span
                  className={cn(
                    'v-dot-pip [corner-shape:round] block size-1.5 overflow-hidden rounded-[999px] bg-(--rest) transition-[width,background-color] duration-[0.25s,0.2s] ease-[cubic-bezier(0.23,1,0.32,1),ease] motion-reduce:transition-[background-color] motion-reduce:duration-200 motion-reduce:ease-[ease]',
                    here ? 'w-6 bg-(--lit)' : 'pointer-fine:group-hover/dot:bg-(--rest-hover)',
                    here && progress !== undefined && 'bg-(--track)',
                  )}
                  aria-hidden="true"
                >
                  {here && progress !== undefined ? (
                    <span
                      className="v-dot-fill [corner-shape:round] block size-full origin-left rounded-[999px] bg-(--lit) rtl:origin-right"
                      style={{ scale: `${Math.min(1, Math.max(0, progress))} 1` }}
                    />
                  ) : null}
                </span>
              </Button>
            </Tooltip>
          </li>
        );
      })}
    </ul>
  </TooltipGroup>
);
PaginationDots.displayName = 'PaginationDots';

export { PaginationDots };
