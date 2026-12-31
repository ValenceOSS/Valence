import { useState } from "react";
import { useLookedUpPicture } from "@ValenceClient/music/useLookedUpPicture";
import {
  MoreHorizontal as MoreHorizontalIcon,
  Ban as BanIcon,
  Download as DownloadIcon,
  Search as SearchIcon,
} from "@keyline-icons/react";
import { Bin as BinFilledIcon } from "@keyline-icons/react/fill";
import { GroupedMenu } from "@ValenceScreens/components/GroupedMenu/GroupedMenu";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Sentence } from "@ValenceScreens/components/Sentence/Sentence";
import { PreviewButton } from "@ValenceScreens/components/PreviewButton/PreviewButton";
import { formatDuration } from "@ValenceCore/functions/formatDuration";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { cn } from "@ValenceLabs/core/functions/cn";
import { trackRowColumns } from "@ValenceScreens/components/TrackList/trackRowColumns";
import { SONG_SEPARATOR } from "@ValenceScreens/components/TrackList/SONG_SEPARATOR";
import type { MissingSongRowProps } from "@ValenceScreens/components/TrackList/components/MissingSongRow/MissingSongRow.types";
import { t } from "@ValenceI18n/t";

/**
 * A song a playlist holds that the library does not have yet, drawn in its place among the songs
 * it does — numbered with them, muted, its album's cover faded, as a missing
 * episode is drawn among a programme's. Where there is a preview of it, a play mark over its cover,
 * or its number where the list shows no covers, plays it. Its Request button asks for the song, or
 * finds the album it is on where the server cannot fetch a song on its own, where that may be done;
 * a song somebody has asked for already says it is requested in its place. Its menu links it to the
 * library's own copy or takes it out of a playlist of yours.
 *
 * @param number - Where it sits in the list.
 * @param title - The song.
 * @param artist - Who it is by.
 * @param album - The album it is on, where the playlist says.
 * @param coverUrl - Its album's cover, where one is known, drawn once the server has found it.
 * @param seconds - How long it runs, where that is known.
 * @param previewUrl - Where a short preview of it plays from, where Deezer has one.
 * @param showsAlbum - Whether the list names each song's album.
 * @param showsArtwork - Whether the list draws each song's cover.
 * @param columns - The columns its list lays every row out in, so it lines up with them.
 * @param asksForTheSong - Whether its Request button asks for the song itself, not its album.
 * @param isRequested - Whether somebody has asked for the song on its own already.
 * @param onChoose - Requests it, or its album, where somebody may.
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
  columns,
  asksForTheSong = false,
  isRequested = false,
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
        "group relative grid items-center gap-3 rounded-tile px-3 py-2",
        SONG_SEPARATOR,
        columns ?? trackRowColumns(showsAlbum),
      )}
    >
      <span className="relative flex size-8 items-center justify-center text-sm tabular-nums text-muted">
        {number.toString()}
        {showsArtwork ? null : <PreviewButton src={previewUrl} title={title} over="number" />}
      </span>

      <span className="flex min-w-0 items-center gap-3">
        {showsArtwork ? (
          <span className="relative size-10 shrink-0 overflow-hidden rounded-thumb bg-raised ring-1 ring-dashed ring-line">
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

            <PreviewButton src={previewUrl} title={title} over="cover" />
          </span>
        ) : null}

        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[0.9375rem] font-medium text-muted">{title}</span>

          <span className="truncate text-[0.8125rem] text-muted">
            {onArtist === undefined ? (
              t("common.artistNotInYourLibrary", { artist })
            ) : (
              <Sentence
                words="common.artistNotInYourLibrary"
                fillings={{
                  artist: (
                    <Button
                      variant="plain"
                      morph={false}
                      tooltip={false}
                      className="[font-size:inherit] pointer-fine:hover:underline"
                      onClick={onArtist}
                    >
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
        <span className="hidden min-w-0 truncate text-[0.8125rem] text-muted md:block">
          {album === null ? (
            ""
          ) : onAlbum === undefined ? (
            album
          ) : (
            <Button
              variant="plain"
              morph={false}
              tooltip={false}
              className="block max-w-full truncate [font-size:inherit] pointer-fine:hover:underline [&>.v-btn-text]:inline"
              onClick={onAlbum}
            >
              {album}
            </Button>
          )}
        </span>
      ) : null}

      <span className="flex justify-end">
        {isRequested ? (
          <span className="text-[0.8125rem] text-muted">{t("common.requested")}</span>
        ) : onChoose === undefined ? null : (
          <Button
            variant="secondary"
            size="xs"
            shape="pill"
            aria-label={
              asksForTheSong
                ? t("common.requestTitle", { title })
                : t("common.requestTheAlbumTitleIsOn", { title })
            }
            tooltip={false}
            onClick={onChoose}
          >
            {t("common.request")}
            <Icon of={DownloadIcon} size={14} />
          </Button>
        )}
      </span>

      <span className="text-end text-sm tabular-nums text-muted">
        {seconds === null ? "" : formatDuration(seconds)}
      </span>

      {onRemove === undefined && onFind === undefined && onBlock === undefined ? (
        <span />
      ) : (
        <GroupedMenu
          label={t("common.moreForTitle", { title })}
          icon={MoreHorizontalIcon}
          shape="pill"
          className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100"
          groups={[
            {
              items: [
                ...(onFind === undefined
                  ? []
                  : [
                      {
                        id: "find",
                        label: t("common.findInLibrary"),
                        icon: SearchIcon,
                        onChoose: onFind,
                      },
                    ]),
                ...(onRemove === undefined
                  ? []
                  : [
                      {
                        id: "remove",
                        label: t("common.removeFromThisPlaylist"),
                        icon: BinFilledIcon,
                        onChoose: onRemove,
                      },
                    ]),
                ...(onBlock === undefined
                  ? []
                  : [
                      {
                        id: "block",
                        label: t("screens.missingSongRow.doNotSuggestArtist", { artist }),
                        icon: BanIcon,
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

MissingSongRow.displayName = "MissingSongRow";

export { MissingSongRow };
