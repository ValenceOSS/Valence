import { ChevronsUpDown as ChevronsUpDownIcon } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { SettingList } from '@ValenceUI/SettingList';
import { SettingRow } from '@ValenceUI/SettingRow';
import { Switch } from '@ValenceUI/Switch';
import { Icon } from '@ValenceUI/Icon';
import { cn } from '@ValenceUI/cn';
import { OptionMenu } from '@ValenceUI/OptionMenu';
import { describeCeiling } from '@ValenceContracts/schemas/LibraryAccess';
import type { LibraryReach } from '@ValenceContracts/schemas/LibraryAccess';
import { AGE_CHOICES } from '@ValenceScreens/components/AdminArea/ageChoices';
import type { LibraryReachListProps } from './LibraryReachList.types';
import { say } from '@ValenceI18n/say';

const NOTHING_CHANGING: ReadonlySet<string> = new Set();

/**
 * Every library as a setting row, with a switch for whether somebody may see it and, where they may,
 * the age they are limited to there and whether things with no rating get through that limit, for an
 * administrator deciding for an account and an owner deciding for one of its profiles.
 *
 * @param shelves - Every library, as it stands.
 * @param whose - The name of whoever is being decided for.
 * @param onChange - Told what changed about one library.
 * @param agesFor - The ages a library may be limited to, where not every age may be chosen.
 * @param changing - The libraries whose changes are being kept.
 * @param isInset - Whether the rows sit inside a card's edges rather than on the page.
 */
const LibraryReachList = <Shelf extends LibraryReach>({
  shelves,
  whose,
  onChange,
  agesFor = () => AGE_CHOICES,
  changing = NOTHING_CHANGING,
  isInset = false,
}: LibraryReachListProps<Shelf>) =>
  shelves.length === 0 ? (
    <p className={cn('text-sm text-text-muted', isInset ? 'p-4' : '')}>
      {say('common.thereAreNoLibrariesYet')}
    </p>
  ) : (
    <SettingList isInset={isInset}>
      {shelves.map((shelf) => (
        <SettingRow key={shelf.id} title={shelf.name}>
          {!shelf.mayView || shelf.maximumAge === null ? null : (
            <Button
              variant={shelf.allowsUnrated ? 'glossy' : 'ghost'}
              size="sm"
              aria-pressed={shelf.allowsUnrated}
              disabled={changing.has(shelf.id)}
              label={say('screens.adminArea.accountsPanel.allowUncertificatedThingsInNameFor', {
                name: shelf.name,
                name2: whose,
              })}
              onClick={() => {
                onChange(shelf, {
                  allowsUnrated: !shelf.allowsUnrated,
                  maximumAge: shelf.maximumAge ?? 0,
                });
              }}
            >
              {say('common.allowUnrated')}
            </Button>
          )}

          {!shelf.mayView ? null : (
            <OptionMenu
              label={say('screens.adminArea.accountsPanel.ageLimitInNameForName2', {
                name: shelf.name,
                name2: whose,
              })}
              groups={[
                {
                  name: say('common.nothingAbove'),
                  selectedId: shelf.maximumAge === null ? 'none' : String(shelf.maximumAge),
                  onSelect: (id) => {
                    onChange(shelf, {
                      maximumAge: id === 'none' ? null : Number.parseInt(id, 10),
                    });
                  },
                  options: agesFor(shelf),
                },
              ]}
              trigger={
                <>
                  <span className="truncate">{describeCeiling(shelf.maximumAge)}</span>

                  <Icon of={ChevronsUpDownIcon} size={14} className="shrink-0" />
                </>
              }
              triggerShape="field"
              align="end"
              className="w-40 max-w-full"
            />
          )}

          <Switch
            label={
              shelf.mayView
                ? say('screens.adminArea.accountsPanel.keepNameFromName2', {
                    name: shelf.name,
                    name2: whose,
                  })
                : say('screens.adminArea.accountsPanel.letNameSeeName2', {
                    name: whose,
                    name2: shelf.name,
                  })
            }
            isLabelHidden
            isOn={shelf.mayView}
            disabled={changing.has(shelf.id)}
            onToggle={() => {
              onChange(shelf, { mayView: !shelf.mayView });
            }}
          />
        </SettingRow>
      ))}
    </SettingList>
  );

LibraryReachList.displayName = 'LibraryReachList';

export { LibraryReachList };
