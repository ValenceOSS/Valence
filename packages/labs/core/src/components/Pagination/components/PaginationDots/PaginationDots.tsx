import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Tooltip } from '@ValenceLabs/core/components/Tooltip/Tooltip';
import { TooltipGroup } from '@ValenceLabs/core/components/TooltipGroup/TooltipGroup';
import type { PaginationProps } from '@ValenceLabs/core/components/Pagination/Pagination.types';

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
      className={['v-dots', className].filter(Boolean).join(' ')}
      data-tone={tone}
    >
      {Array.from({ length: count }, (_, at) => {
        const name = names?.[at];
        const here = at === page;
        return (
          <li key={at} className="v-dots-li">
            <Tooltip label={name ?? ''} disabled={name === undefined}>
              <Button
                variant="plain"
                morph={false}
                className="v-dot"
                aria-label={name === undefined ? `Show page ${at + 1}` : `Show ${name}`}
                aria-current={here || undefined}
                data-here={here || undefined}
                data-filling={(here && progress !== undefined) || undefined}
                onClick={() => onPageChange(at)}
              >
                <span className="v-dot-pip" aria-hidden="true">
                  {here && progress !== undefined ? (
                    <span
                      className="v-dot-fill"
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
