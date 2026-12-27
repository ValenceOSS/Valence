import { RotateCcw as ResetIcon } from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { DataTable } from '@ValenceLabs/core/components/DataTable/DataTable';
import type { DataTableColumn } from '@ValenceLabs/core/components/DataTable/DataTable.types';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DialogFooter } from '@ValenceLabs/core/components/DialogFooter/DialogFooter';
import { DialogHeader } from '@ValenceLabs/core/components/DialogHeader/DialogHeader';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
import { arrangeMusicHome } from '@ValenceClient/music/arrangeMusicHome';
import { useMusicPreferences } from '@ValenceClient/music/useMusicPreferences';
import { MUSIC_HEROES } from '@ValenceContracts/schemas/MusicPreferences';
import type { MusicHero, MusicHomeSection } from '@ValenceContracts/schemas/MusicPreferences';
import { describeMusicHomeSection } from '@ValenceScreens/music/describeMusicHomeSection';
import { NeverSuggested } from './components/NeverSuggested/NeverSuggested';
import type { CustomiseMusicHomeProps, SectionRow } from './CustomiseMusicHome.types';
import { say } from '@ValenceI18n/say';

const HERO_NAMES: Record<MusicHero, () => string> = {
  newest: () => say('screens.musicHome.musicFeature.newestInYourLibrary'),
  recentlyPlayed: () => say('screens.smartRules.lastPlayed'),
  followedReleases: () => say('screens.musicHome.hero.followedReleases'),
  trending: () => say('screens.musicHome.hero.trending'),
  featuredMix: () => say('screens.musicHome.hero.featuredMix'),
  off: () => say('screens.adminArea.sourcedField.nothing'),
};

/**
 * Where a profile lays out its music home: what the head of the page leads with, and every section,
 * each shown or hidden and dragged, or moved with the arrow keys on its handle, into its place,
 * kept for this profile as soon as it is changed. Reset puts every section back in its usual place,
 * shown, under the newest album. Under them are the artists and genres it never wants suggested.
 *
 * @param isOpen - Whether it is open.
 * @param onClose - Closes it.
 */
const CustomiseMusicHome = ({ isOpen, onClose }: CustomiseMusicHomeProps) => {
  const { preferences, change } = useMusicPreferences();
  const { shown, hidden } = arrangeMusicHome(preferences?.order ?? [], preferences?.hidden ?? []);
  const every = [...shown, ...hidden];
  const hero = preferences?.hero ?? 'newest';

  const putInOrder = (ids: readonly string[]) => {
    void change({
      order: ids.flatMap((id) => shown.find((section) => section === id) ?? []),
    });
  };

  const toggle = (section: MusicHomeSection) => {
    const isHidden = hidden.includes(section);

    void change({
      order: every,
      hidden: isHidden ? hidden.filter((one) => one !== section) : [...hidden, section],
    });
  };

  const columnsFor = (isShown: boolean): DataTableColumn<SectionRow>[] => [
    {
      id: 'name',
      header: isShown ? say('common.sections') : say('common.hidden'),
      enableSorting: false,
      meta: { fills: true },
      cell: ({ row }) => {
        const { name, about } = describeMusicHomeSection(row.original.id);

        return (
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="font-medium text-text">{name}</span>
            <span className="text-xs text-muted">{about}</span>
          </span>
        );
      },
    },
    {
      id: 'shown',
      header: '',
      enableSorting: false,
      meta: { end: true },
      cell: ({ row }) => (
        <Switch
          label={say('ui.pageDots.showName', {
            name: describeMusicHomeSection(row.original.id).name,
          })}
          hideLabel
          checked={isShown}
          onCheckedChange={() => {
            toggle(row.original.id);
          }}
        />
      ),
    },
  ];

  return (
    <Dialog
      label={say('screens.musicHome.customiseTheMusicHome')}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      focusFirst
    >
      <DialogHeader close closeLabel={say('common.close')}>
        <DialogTitle>{say('screens.musicHome.customiseTheMusicHome')}</DialogTitle>
      </DialogHeader>

      <DialogContent>
        <div className="flex flex-col gap-6">
          <List inset>
            <ListRow title={say('screens.musicHome.leadWith')}>
              <Select
                aria-label={say('screens.musicHome.leadWith')}
                size="sm"
                value={hero}
                onValueChange={(id) => {
                  const chosen = MUSIC_HEROES.find((one) => one === id);

                  if (chosen !== undefined) {
                    void change({ hero: chosen });
                  }
                }}
              >
                {MUSIC_HEROES.map((one) => (
                  <SelectItem key={one} value={one}>
                    {HERO_NAMES[one]()}
                  </SelectItem>
                ))}
              </Select>
            </ListRow>
            {hero === 'newest' ? (
              <ListRow title={say('screens.musicHome.leaveOutRequested')}>
                <Switch
                  label={say('screens.musicHome.leaveOutRequested')}
                  hideLabel
                  checked={preferences?.heroLeavesOutRequests ?? true}
                  onCheckedChange={() => {
                    void change({
                      heroLeavesOutRequests: !(preferences?.heroLeavesOutRequests ?? true),
                    });
                  }}
                />
              </ListRow>
            ) : null}
          </List>

          <DataTable
            height="auto"
            label={say('common.sections')}
            columns={columnsFor(true)}
            rows={shown.map((id) => ({ id }))}
            getRowId={(section) => section.id}
            getRowName={(section) => describeMusicHomeSection(section.id).name}
            onReorder={putInOrder}
            className="m-0"
          />

          {hidden.length === 0 ? null : (
            <DataTable
              height="auto"
              label={say('common.hidden')}
              columns={columnsFor(false)}
              rows={hidden.map((id) => ({ id }))}
              getRowId={(section) => section.id}
              className="m-0"
            />
          )}

          <NeverSuggested />
        </div>
      </DialogContent>

      <DialogFooter
        lead={
          <Button
            variant="ghost"
            icon={ResetIcon}
            onClick={() => {
              void change({ order: [], hidden: [], hero: null, heroLeavesOutRequests: true });
            }}
          >
            {say('screens.jobRunner.describeJobGroup.reset')}
          </Button>
        }
        confirm={{ label: say('common.done'), onChoose: onClose }}
      />
    </Dialog>
  );
};

CustomiseMusicHome.displayName = 'CustomiseMusicHome';

export { CustomiseMusicHome };
