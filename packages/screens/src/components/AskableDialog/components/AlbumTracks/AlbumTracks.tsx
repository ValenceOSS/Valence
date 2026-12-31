import { Clock as ClockIcon } from "@keyline-icons/react";
import { cn } from "@ValenceLabs/core/functions/cn";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { t } from "@ValenceI18n/t";
import { HoverHighlight } from "@ValenceLabs/core/components/HoverHighlight/HoverHighlight";
import { useSlidingHighlight } from "@ValenceLabs/core/functions/useSlidingHighlight";
import { trackRowColumns } from "@ValenceScreens/components/TrackList/trackRowColumns";
import { useStopsPreviewsOnLeaving } from "@ValenceClient/music/useStopsPreviewsOnLeaving";
import { MissingSongRow } from "@ValenceScreens/components/TrackList/components/MissingSongRow/MissingSongRow";
import { TRACK_HEADING } from "@ValenceScreens/components/TrackList/TRACK_HEADING";
import type { AlbumTracksProps } from "@ValenceScreens/components/AskableDialog/components/AlbumTracks/AlbumTracks.types";

/**
 * The songs on an album somebody might ask for, laid out as an album of the library's own lays out
 * its songs but drawn as songs the library does not have yet: named columns above them, each
 * song's number, its title muted, who it is by with a word that it is not in the library, and how
 * long it runs, under one highlight that slides between them, split by disc where there is more
 * than one, and the label it came out on beneath them. Where there is a preview of a song, a mark
 * over its number plays it. Each song can be requested on its own, where that may be done.
 *
 * @param tracks - The songs, in order.
 * @param label - The label it came out on, where it is known.
 * @param artist - Who the album is by.
 * @param onArtist - Opens who it is by, where pressing their name may.
 * @param onRequest - Requests a song on its own, where somebody may.
 */
const AlbumTracks = ({ tracks, label, artist, onArtist, onRequest }: AlbumTracksProps) => {
  const discs = [...new Set(tracks.map((track) => track.disc))];
  const columns = trackRowColumns(false);
  const { containerRef, rect, follow, clear } = useSlidingHighlight();

  useStopsPreviewsOnLeaving();

  return (
    <div ref={containerRef} className="relative" onPointerMove={follow} onPointerLeave={clear}>
      <div aria-hidden className={cn(TRACK_HEADING, columns)}>
        <span className="flex size-8 items-center justify-center">#</span>
        <span>{t("common.title")}</span>
        <span />
        <span className="flex justify-end">
          <Icon of={ClockIcon} size={14} />
        </span>
        <span />
      </div>

      <HoverHighlight rect={rect} />

      {discs.map((disc) => (
        <div key={disc} className="flex flex-col">
          {discs.length < 2 ? null : (
            <p className={"px-3 pb-1 pt-3 text-[0.8125rem] font-medium text-muted"}>
              {t("screens.albumTracks.discNumber", { number: disc })}
            </p>
          )}
          <ul className="flex flex-col">
            {tracks
              .filter((track) => track.disc === disc)
              .map((track) => (
                <MissingSongRow
                  key={`${track.disc.toString()}:${track.number.toString()}:${track.title}`}
                  number={track.number}
                  title={track.title}
                  artist={artist}
                  album={null}
                  coverUrl={null}
                  seconds={track.seconds}
                  previewUrl={track.previewUrl ?? null}
                  showsAlbum={false}
                  showsArtwork={false}
                  columns={columns}
                  onArtist={onArtist}
                  asksForTheSong={onRequest !== undefined}
                  onChoose={
                    onRequest === undefined
                      ? undefined
                      : () => {
                          onRequest(track);
                        }
                  }
                />
              ))}
          </ul>
        </div>
      ))}

      {label === null ? null : <p className="px-3 pt-4 text-xs text-muted">{label}</p>}
    </div>
  );
};

AlbumTracks.displayName = "AlbumTracks";

export { AlbumTracks };
