import {
  Heart as HeartFilledIcon,
  ListMusic as ListMusicFilledIcon,
} from '@keyline-icons/react/fill';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { MUSIC_LANES } from '@ValenceScreens/music/musicLanes';
import { useMusicNavigation } from '@ValenceScreens/music/useMusicNavigation';
import type { QuickPicksProps } from './QuickPicks.types';

/**
 * The few things somebody goes back to most, laid out at the top of the music section to reach in
 * one press: their liked songs, their playlists, and the albums they played last or were added last,
 * each a cover beside its name.
 *
 * @param picks - What to show, most wanted first.
 */
const QuickPicks = ({ picks }: QuickPicksProps) => {
  const { open } = useMusicNavigation();

  return picks.length === 0 ? null : (
    <ul className={`grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4 ${MUSIC_LANES.page}`}>
      {picks.map((pick) => (
        <li key={pick.key} className="overflow-hidden rounded-md bg-[var(--card-shell)]">
          <Button
            variant="row"
            size="none"
            className="flex w-full items-center justify-start gap-4 overflow-hidden text-start"
            onClick={() => {
              open(pick.to);
            }}
          >
            <span className="flex size-16 shrink-0 items-center justify-center overflow-hidden bg-surface-raised text-text-muted">
              {pick.artworkUrl === null ? (
                <Icon
                  of={pick.isLiked === true ? HeartFilledIcon : ListMusicFilledIcon}
                  size={22}
                />
              ) : (
                <img
                  src={pick.artworkUrl}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              )}
            </span>
            <span className="min-w-0 truncate text-base font-semibold text-text">{pick.label}</span>
          </Button>
        </li>
      ))}
    </ul>
  );
};

QuickPicks.displayName = 'QuickPicks';

export { QuickPicks };
