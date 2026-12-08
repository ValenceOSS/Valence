import {
  ArrowDown as ArrowDownIcon,
  ArrowUp as ArrowUpIcon,
  RotateCcw as ResetIcon,
  X as XIcon,
} from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { Dialog } from '@ValenceUI/Dialog';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { Icon } from '@ValenceUI/Icon';
import { OptionMenu } from '@ValenceUI/OptionMenu';
import { Switch } from '@ValenceUI/Switch';
import { arrangeMusicHome } from '@ValenceClient/music/arrangeMusicHome';
import { useMusicPreferences } from '@ValenceClient/music/useMusicPreferences';
import { MUSIC_HEROES } from '@ValenceContracts/schemas/MusicPreferences';
import type { MusicHero, MusicHomeSection } from '@ValenceContracts/schemas/MusicPreferences';
import { describeMusicHomeSection } from '@ValenceScreens/music/describeMusicHomeSection';
import type { CustomiseMusicHomeProps } from './CustomiseMusicHome.types';
import { say } from '@ValenceI18n/say';

const HERO_NAMES: Record<MusicHero, () => string> = {
  newest: () => say('screens.musicHome.hero.newest'),
  recentlyPlayed: () => say('screens.musicHome.hero.recentlyPlayed'),
  followedReleases: () => say('screens.musicHome.hero.followedReleases'),
  trending: () => say('screens.musicHome.hero.trending'),
  featuredMix: () => say('screens.musicHome.hero.featuredMix'),
  off: () => say('screens.musicHome.hero.off'),
};

/**
 * Where a profile lays out its music home: what the head of the page leads with, and every section,
 * each shown or hidden and moved up or down, kept for this profile as soon as it is changed. Reset
 * puts every section back in its usual place, shown, under the newest album.
 *
 * @param isOpen - Whether it is open.
 * @param onClose - Closes it.
 */
const CustomiseMusicHome = ({ isOpen, onClose }: CustomiseMusicHomeProps) => {
  const { preferences, change } = useMusicPreferences();
  const { shown, hidden } = arrangeMusicHome(preferences?.order ?? [], preferences?.hidden ?? []);
  const every = [...shown, ...hidden];
  const hero = preferences?.hero ?? 'newest';

  const move = (section: MusicHomeSection, by: -1 | 1) => {
    const at = shown.indexOf(section);
    const to = at + by;
    const other = shown[to];

    if (at === -1 || other === undefined) {
      return;
    }

    const order = [...shown];

    order[at] = other;
    order[to] = section;
    void change({ order });
  };

  const toggle = (section: MusicHomeSection) => {
    const isHidden = hidden.includes(section);

    void change({
      order: every,
      hidden: isHidden ? hidden.filter((one) => one !== section) : [...hidden, section],
    });
  };

  const row = (section: MusicHomeSection, at: number, isShown: boolean) => {
    const { name, about } = describeMusicHomeSection(section);

    return (
      <li key={section} className="flex items-center gap-3 py-2">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium text-text">{name}</span>
          <span className="truncate text-xs text-text-muted">{about}</span>
        </div>
        {isShown ? (
          <>
            <Button
              isIconOnly
              variant="ghost"
              size="sm"
              label={say('screens.musicHome.moveNameUp', { name })}
              disabled={at === 0}
              onClick={() => {
                move(section, -1);
              }}
            >
              <Icon of={ArrowUpIcon} size={16} />
            </Button>
            <Button
              isIconOnly
              variant="ghost"
              size="sm"
              label={say('screens.musicHome.moveNameDown', { name })}
              disabled={at === shown.length - 1}
              onClick={() => {
                move(section, 1);
              }}
            >
              <Icon of={ArrowDownIcon} size={16} />
            </Button>
          </>
        ) : null}
        <Switch
          label={say('screens.musicHome.showName', { name })}
          isLabelHidden
          isOn={isShown}
          onToggle={() => {
            toggle(section);
          }}
        />
      </li>
    );
  };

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
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-medium text-text">
                {say('screens.musicHome.leadWith')}
              </span>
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
            </div>
            {hero === 'newest' ? (
              <Switch
                label={say('screens.musicHome.leaveOutRequested')}
                isOn={preferences?.heroLeavesOutRequests ?? true}
                onToggle={() => {
                  void change({
                    heroLeavesOutRequests: !(preferences?.heroLeavesOutRequests ?? true),
                  });
                }}
              />
            ) : null}
          </div>

          <section aria-label={say('screens.musicHome.sections')} className="flex flex-col gap-1">
            <h3 className="text-xs font-semibold text-text-muted">
              {say('screens.musicHome.sections')}
            </h3>
            <ul className="flex flex-col divide-y divide-border">
              {shown.map((section, at) => row(section, at, true))}
            </ul>
          </section>

          {hidden.length === 0 ? null : (
            <section
              aria-label={say('screens.musicHome.hiddenSections')}
              className="flex flex-col gap-1"
            >
              <h3 className="text-xs font-semibold text-text-muted">
                {say('screens.musicHome.hiddenSections')}
              </h3>
              <ul className="flex flex-col divide-y divide-border">
                {hidden.map((section, at) => row(section, at, false))}
              </ul>
            </section>
          )}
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
            {say('screens.musicHome.resetLayout')}
          </Button>
        }
        confirm={{ label: say('common.done'), onChoose: onClose }}
      />
    </Dialog>
  );
};

CustomiseMusicHome.displayName = 'CustomiseMusicHome';

export { CustomiseMusicHome };
