import { useState } from 'react';
import { useLookedUpPicture } from '@ValenceClient/music/useLookedUpPicture';
import {
  MoreHorizontal as MoreHorizontalIcon,
  Ban as BanIcon,
  Plus as PlusIcon,
  Search as SearchIcon,
} from '@keyline-icons/react';
import { Bin as BinFilledIcon } from '@keyline-icons/react/fill';
import { ActionMenu } from '@ValenceUI/ActionMenu';
import { Button } from '@ValenceUI/Button';
import { Sentence } from '@ValenceScreens/components/Sentence/Sentence';
import { PreviewButton } from '@ValenceScreens/components/PreviewButton/PreviewButton';
import { formatDuration } from '@ValenceCore/functions/formatDuration';
import { Icon } from '@ValenceUI/Icon';
import { cn } from '@ValenceUI/cn';
import { trackRowColumns } from '@ValenceScreens/components/TrackList/trackRowColumns';
import type { MissingSongRowProps } from './MissingSongRow.types';
import { say } from '@ValenceI18n/say';

/**
 * A song a playlist holds that the library does not have yet, drawn in its place among the songs
 * it does — numbered with them, muted, its album's cover faded under a download mark, as a missing
 * episode is drawn among a programme's. Where there is a preview of it, a play mark over its cover,
 * or its number where the list shows no covers, plays it. Its Request button finds the album it is
 * on to request, where that may be done, and its menu takes it out of a playlist of yours.
 *
 * @param number - Where it sits in the list.
 * @param title - The song.
 * @param artist - Who it is by.
 * @param album - The album it is on, where the playlist says.
 * @param coverUrl - Its album's cover, where one is known, drawn once the server has found it.
 * @param seconds - How long it runs, where that is known.
 * @param previewUrl - Where a short preview of it plays from, where Apple Music has one.
 * @param showsAlbum - Whether the list names each song's album.
 * @param showsArtwork - Whether the list draws each song's cover.
 * @param onChoose - Finds its album to request, where somebody may.
 * @param onRemove - Takes it out, where this is a playlist of yours.
 * @param onFind - Looks for it in the library to link by hand, where this is a playlist of yours.
 * @param onBlock - Never suggests its artist again, where it was suggested.
 * @param onArtist - Opens its artist, where pressing their name may.
 * @param onAlbum - Opens the album it is on, where pressing its name may.
 */
const MissingSongRow = ({
  number,
  title,
  artist,
  album,
  coverUrl,
  seconds = null,
  previewUrl = null,
  showsAlbum,
  showsArtwork,
  onChoose,
  onRemove,
  onFind,
  onBlock,
  onArtist,
  onAlbum,
}: MissingSongRowProps) => {
  const [isCoverMissing, setIsCoverMissing] = useState(false);
  const cover = useLookedUpPicture(coverUrl).src;

  return (
    <li
      data-highlight
      className={cn(
        'group relative grid items-center gap-3 rounded-md px-3 py-1.5',
        trackRowColumns(showsAlbum),
      )}
    >
      <span className="relative flex size-8 items-center justify-center text-sm tabular-nums text-text-muted">
        {number.toString()}
        {showsArtwork ? null : <PreviewButton src={previewUrl} title={title} over="number" />}
      </span>

      <span className="flex min-w-0 items-center gap-3">
        {showsArtwork ? (
          <span className="relative size-10 shrink-0 overflow-hidden rounded-sm bg-surface-raised ring-1 ring-dashed ring-line">
            {cover === null || isCoverMissing ? null : (
              <img
                src={cover}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover opacity-40 grayscale"
                onError={() => {
                  setIsCoverMissing(true);
                }}
              />
            )}

            <span className="absolute inset-0 flex items-center justify-center text-text-muted">
              <Icon of={PlusIcon} size={16} />
            </span>
            <PreviewButton src={previewUrl} title={title} over="cover" />
          </span>
        ) : null}

        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[0.9375rem] font-medium text-text-muted">{title}</span>

          <span className="truncate text-[0.8125rem] text-text-muted">
            {onArtist === undefined ? (
              say('common.artistNotInYourLibrary', { artist })
            ) : (
              <Sentence
                words="common.artistNotInYourLibrary"
                fillings={{
                  artist: (
                    <Button variant="subtle" size="none" hasTooltip={false} onClick={onArtist}>
                      {artist}
                    </Button>
                  ),
                }}
              />
            )}
          </span>
        </span>
      </span>

      {showsAlbum ? (
        <span className="hidden min-w-0 truncate text-[0.8125rem] text-text-muted md:block">
          {album === null ? (
            ''
          ) : onAlbum === undefined ? (
            album
          ) : (
            <Button
              variant="subtle"
              size="none"
              hasTooltip={false}
              className="truncate"
              onClick={onAlbum}
            >
              {album}
            </Button>
          )}
        </span>
      ) : null}

      <span className="flex justify-end">
        {onChoose === undefined ? null : (
          <Button
            variant="soft"
            size="sm"
            isPill
            label={say('common.requestTheAlbumTitleIsOn', { title })}
            hasTooltip={false}
            onClick={onChoose}
          >
            {say('common.request')}
            <Icon of={PlusIcon} size={14} />
          </Button>
        )}
      </span>

      <span className="text-end text-sm tabular-nums text-text-muted">
        {seconds === null ? '' : formatDuration(seconds)}
      </span>

      {onChoose === undefined &&
      onRemove === undefined &&
      onFind === undefined &&
      onBlock === undefined ? (
        <span />
      ) : (
        <ActionMenu
          label={say('common.moreForTitle', { title })}
          align="end"
          size="sm"
          className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100"
          trigger={<Icon of={MoreHorizontalIcon} size={18} />}
          groups={[
            {
              items: [
                ...(onFind === undefined
                  ? []
                  : [
                      {
                        id: 'find',
                        label: say('common.findInLibrary'),
                        icon: <Icon of={SearchIcon} size={16} />,
                        onChoose: onFind,
                      },
                    ]),
                ...(onChoose === undefined
                  ? []
                  : [
                      {
                        id: 'request',
                        label: say('common.requestItsAlbum'),
                        icon: <Icon of={PlusIcon} size={16} />,
                        onChoose,
                      },
                    ]),
                ...(onRemove === undefined
                  ? []
                  : [
                      {
                        id: 'remove',
                        label: say('common.removeFromThisPlaylist'),
                        icon: <Icon of={BinFilledIcon} size={16} />,
                        onChoose: onRemove,
                      },
                    ]),
                ...(onBlock === undefined
                  ? []
                  : [
                      {
                        id: 'block',
                        label: say('screens.missingSongRow.doNotSuggestArtist', { artist }),
                        icon: <Icon of={BanIcon} size={16} />,
                        onChoose: onBlock,
                      },
                    ]),
              ],
            },
          ]}
        />
      )}
    </li>
  );
};

MissingSongRow.displayName = 'MissingSongRow';

export { MissingSongRow };
