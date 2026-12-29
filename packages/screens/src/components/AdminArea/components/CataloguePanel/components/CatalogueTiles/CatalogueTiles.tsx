import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Toggle } from '@ValenceLabs/core/components/Toggle/Toggle';
import { ToggleGroup } from '@ValenceLabs/core/components/ToggleGroup/ToggleGroup';
import { TITLE_STATUS_NAMES } from '@ValenceClient/requests/TITLE_STATUS_NAMES';
import { TITLE_STATUSES } from '@ValenceContracts/schemas/AdminCatalogue';
import { TITLE_STATUS_TONES } from '@ValenceScreens/requests/TITLE_STATUS_TONES';
import type { TitleStatus } from '@ValenceContracts/schemas/AdminCatalogue';
import type { CatalogueTilesProps } from './CatalogueTiles.types';
import { say } from '@ValenceI18n/say';

/**
 * The Catalogue's statuses as a row of choices to filter by, each with its mark, its name and how
 * many titles stand there, the same mark each poster wears. A status nothing stands at is left out,
 * unless it is the one chosen.
 *
 * @param counts - How many titles stand at each status.
 * @param total - How many titles there are in all.
 * @param value - The status chosen, or every one.
 * @param onChange - Told the status chosen.
 */
const CatalogueTiles = ({ counts, total, value, onChange }: CatalogueTilesProps) => {
  const pills: {
    id: TitleStatus | 'all';
    label: string;
    count: number;
  }[] = [
    { id: 'all', label: say('common.everything'), count: total },
    ...TITLE_STATUSES.filter((status) => counts[status] > 0 || status === value).map((status) => ({
      id: status,
      label: TITLE_STATUS_NAMES[status],
      count: counts[status],
    })),
  ];

  return (
    <div className="valence-rail -mx-1 overflow-x-auto px-1 pb-1">
      <ToggleGroup
        label={say('common.status')}
        size="sm"
        value={value}
        onValueChange={(next) => {
          const chosen = pills.find((pill) => pill.id === next);

          if (chosen !== undefined) {
            onChange(chosen.id);
          }
        }}
        className="w-max"
      >
        {pills.map((pill) => (
          <Toggle key={pill.id} value={pill.id}>
            <span className="flex items-center gap-2">
              {pill.id === 'all' ? null : (
                <Badge
                  size="xs"
                  tone={TITLE_STATUS_TONES[pill.id].badge}
                  icon={TITLE_STATUS_TONES[pill.id].icon ?? null}
                  aria-hidden="true"
                />
              )}
              {pill.label}
              <Badge size="count" tone={pill.id === value ? 'contrast' : 'quiet'}>
                {pill.count.toLocaleString()}
              </Badge>
            </span>
          </Toggle>
        ))}
      </ToggleGroup>
    </div>
  );
};

CatalogueTiles.displayName = 'CatalogueTiles';

export { CatalogueTiles };
