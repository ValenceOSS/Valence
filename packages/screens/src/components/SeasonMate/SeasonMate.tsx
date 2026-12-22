import { MediaTile } from '@ValenceLabs/core/components/MediaTile/MediaTile';
import { artworkUrl } from '@ValenceClient/library/artworkUrl';
import { formatDuration } from '@ValenceCore/functions/formatDuration';
import { describeEpisodeNumbers } from '@ValenceCore/functions/describeEpisodeNumbers';
import type { SeasonMateProps } from './SeasonMate.types';
import { say } from '@ValenceI18n/say';

/**
 * Another episode of the season being looked at, as a wide tile: its picture, how far into it somebody
 * got along its foot, and its number and name. The programme's name is left off, since every tile
 * beside it is the same programme.
 *
 * @param episode - The episode.
 * @param watched - How much of it has been watched, where any has.
 * @param namesItsShow - Whether to say which show it is from, where nothing around it does.
 * @param onSelect - Told the episode was chosen.
 */
const SeasonMate = ({ episode, watched, namesItsShow = false, onSelect }: SeasonMateProps) => {
  const number =
    episode.episodeNumber === null || episode.episodeNumber === undefined
      ? null
      : describeEpisodeNumbers(episode.episodeNumber, episode.episodeNumberEnd);
  const runs = formatDuration(episode.durationSeconds);
  const show =
    !namesItsShow || episode.seriesTitle === null || episode.seriesTitle === undefined
      ? null
      : episode.seriesTitle;
  const partWatched = watched !== undefined && watched > 0 && watched < 1;

  return (
    <MediaTile
      shape="wide"
      title={number === null ? episode.title : `${number}. ${episode.title}`}
      subtitle={[
        show,
        watched !== undefined && watched >= 1 ? `${runs} · ${say('common.watched')}` : runs,
      ]
        .filter((part) => part !== null)
        .join(' · ')}
      label={
        number === null
          ? episode.title
          : say('screens.mediaDetailDialog.seasonMate.episodeNumberTitle', {
              number,
              title: episode.title,
            })
      }
      picture={episode.hasBackdrop ? artworkUrl(episode.id, 'backdrop', { size: 'medium' }) : null}
      {...(partWatched
        ? {
            meter: {
              value: watched,
              label: say('ui.watchedBar.valueWatched', {
                value: Math.round(watched * 100).toString(),
              }),
            },
          }
        : {})}
      onPress={onSelect}
      className="w-56 shrink-0 snap-start sm:w-60"
    />
  );
};

SeasonMate.displayName = 'SeasonMate';

export { SeasonMate };
