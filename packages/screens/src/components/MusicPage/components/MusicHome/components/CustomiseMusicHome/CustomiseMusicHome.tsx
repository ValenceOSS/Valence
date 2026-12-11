import {
  GripVertical as GripVerticalIcon,
  RotateCcw as ResetIcon,
  X as XIcon,
} from '@keyline-icons/react';
import { DataTable } from '@ValenceUI/DataTable';
import type { DataTableColumn } from '@ValenceUI/DataTable.types';
import { Button } from '@ValenceUI/Button';
import { Dialog } from '@ValenceUI/Dialog';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { Icon } from '@ValenceUI/Icon';
import { OptionMenu } from '@ValenceUI/OptionMenu';
import { SettingList } from '@ValenceUI/SettingList';
import { SettingRow } from '@ValenceUI/SettingRow';
import { Switch } from '@ValenceUI/Switch';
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
 * each shown or hidden and dragged into its place, kept for this profile as soon as it is changed. Reset
 * puts every section back in its usual place, shown, under the newest album. Under them are the
 * artists and genres it never wants suggested.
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
    ...(isShown
      ? [
          {
            id: 'drag',
            header: '',
            enableSorting: false,
            meta: { shrinks: true },
            cell: () => (
              <Icon
                of={GripVerticalIcon}
                size={16}
                tone="muted"
                label={say('common.dragToChangeTheOrder')}
              />
            ),
          } satisfies DataTableColumn<SectionRow>,
        ]
      : []),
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
            <span className="text-xs text-text-muted">{about}</span>
          </span>
        );
      },
    },
    {
      id: 'shown',
      header: '',
      enableSorting: false,
      meta: { shrinks: true },
      cell: ({ row }) => (
        <Switch
          label={say('ui.pageDots.showName', {
            name: describeMusicHomeSection(row.original.id).name,
          })}
          isLabelHidden
          isOn={isShown}
          onToggle={() => {
            toggle(row.original.id);
          }}
        />
      ),
    },
  ];

  return (
    <Dialog
      label={say('screens.musicHome.customiseTheMusicHome')}
      isOpen={isOpen}
      onClose={onClose}
    >
      <DialogTitle title={say('screens.musicHome.customiseTheMusicHome')}>
        <Button isIconOnly variant="ghost" label={say('common.close')} size="sm" onClick={onClose}>
          <Icon of={XIcon} size={16} />
        </Button>
      </DialogTitle>

      <DialogContent>
        <div className="flex flex-col gap-6">
          <SettingList>
            <SettingRow title={say('screens.musicHome.leadWith')}>
              <OptionMenu
                label={say('screens.musicHome.leadWith')}
                triggerShape="button"
                align="end"
                trigger={<>{HERO_NAMES[hero]()}</>}
                groups={[
                  {
                    name: say('screens.musicHome.leadWith'),
                    options: MUSIC_HEROES.map((one) => ({ id: one, label: HERO_NAMES[one]() })),
                    selectedId: hero,
                    onSelect: (id) => {
                      const chosen = MUSIC_HEROES.find((one) => one === id);

                      if (chosen !== undefined) {
                        void change({ hero: chosen });
                      }
                    },
                  },
                ]}
              />
            </SettingRow>
            {hero === 'newest' ? (
              <SettingRow title={say('screens.musicHome.leaveOutRequested')}>
                <Switch
                  label={say('screens.musicHome.leaveOutRequested')}
                  isLabelHidden
                  isOn={preferences?.heroLeavesOutRequests ?? true}
                  onToggle={() => {
                    void change({
                      heroLeavesOutRequests: !(preferences?.heroLeavesOutRequests ?? true),
                    });
                  }}
                />
              </SettingRow>
            ) : null}
          </SettingList>

          <DataTable
            height="compact"
            label={say('common.sections')}
            columns={columnsFor(true)}
            rows={shown.map((id) => ({ id }))}
            getRowId={(section) => section.id}
            onReorder={putInOrder}
            className="m-0"
          />

          {hidden.length === 0 ? null : (
            <DataTable
              height="compact"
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
            size="sm"
            onClick={() => {
              void change({ order: [], hidden: [], hero: null, heroLeavesOutRequests: true });
            }}
          >
            <Icon of={ResetIcon} size={16} />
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
