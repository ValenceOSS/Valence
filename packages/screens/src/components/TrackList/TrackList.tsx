import { useMayRequestSongs } from "@ValenceClient/requests/useMayRequestSongs";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { TRACK_HEADING } from "@ValenceScreens/components/TrackList/TRACK_HEADING";
import { SONG_SEPARATOR } from "@ValenceScreens/components/TrackList/SONG_SEPARATOR";
import type { ReactNode } from "react";
import { useTable } from "@tanstack/react-table";
import type { SortingState } from "@tanstack/react-table";
import { Reorder } from "motion/react";
import {
  ArrowDown as ArrowDownIcon,
  ArrowUp as ArrowUpIcon,
  Clock as ClockIcon,
} from "@keyline-icons/react";
import { Pause as PauseFilledIcon, Play as PlayFilledIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { HoverHighlight } from "@ValenceLabs/core/components/HoverHighlight/HoverHighlight";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { cn } from "@ValenceLabs/core/functions/cn";
import { VirtualGrid } from "@ValenceLabs/core/components/VirtualGrid/VirtualGrid";
import { useSlidingHighlight } from "@ValenceLabs/core/functions/useSlidingHighlight";
import { formatDuration } from "@ValenceCore/functions/formatDuration";
import { albumArtworkUrl } from "@ValenceClient/music/fetchMusic";
import { useFavourites } from "@ValenceClient/library/useFavourites";
import { useWatchingProfile } from "@ValenceClient/profiles/useWatchingProfile";
import { ExplicitMark } from "@ValenceScreens/components/ExplicitMark/ExplicitMark";
import { Equaliser } from "@ValenceScreens/components/Equaliser/Equaliser";
import { MusicArtwork } from "@ValenceScreens/components/MusicArtwork/MusicArtwork";
import { TrackMenu } from "@ValenceScreens/components/TrackMenu/TrackMenu";
import { useMusicPlayer } from "@ValenceClient/music/useMusicPlayer";
import { useMusicNavigation } from "@ValenceScreens/music/useMusicNavigation";
import { KeepHeart } from "@ValenceScreens/components/KeepHeart/KeepHeart";
import { MissingSongRow } from "@ValenceScreens/components/TrackList/components/MissingSongRow/MissingSongRow";
import { trackRowColumns } from "@ValenceScreens/components/TrackList/trackRowColumns";
import { trackListColumns } from "@ValenceScreens/components/TrackList/trackListColumns";
import { trackListFeatures } from "@ValenceScreens/components/TrackList/trackListFeatures";
import type {
  TrackListMissingSong,
  TrackListProps,
} from "@ValenceScreens/components/TrackList/TrackList.types";
import { t } from "@ValenceI18n/t";

const LONG_LIST = 150;
const ONE_ACROSS = 100_000;

/**
 * Songs in a list, one to a row: where it sits, what it is and who it is by, the album it is from,
 * whether you like it, how long it is, and everything else to do with it behind a menu.
 *
 * One background follows the pointer from row to row, as it does down a table. The song playing is
 * drawn in bold, with moving bars where its number was, so it can be found in a long list at a
 * glance, and pointing at it offers to pause it rather than to start it again.
 * Pressing a song's title plays the list from that song, which is what anybody pressing it in the
 * middle of an album means. Every artist named links to their page.
 *
 * @param label - What the list is, for anybody not looking at it.
 * @param tracks - The songs, in the order they play.
 * @param onPlay - Plays the list from a song.
 * @param showsAlbum - Whether to name each song's album, which an album's own page does not need.
 * @param showsArtwork - Whether to draw each song's cover beside it.
 * @param numbering - Each song's number on its album, or where it sits in this list.
 * @param onRemove - Takes a song out, where this is a playlist of yours.
 * @param onUnlink - Unlinks a song from the track it plays, where this is a playlist of yours.
 * @param onMove - Moves a song one place up or down, where this is a playlist of yours.
 * @param onReorder - Told a song was dragged from one place to another, where this is a playlist of
 *   yours; the rows can only be dragged where it is given, and while no song is missing from it.
 * @param missing - Songs the list holds that the library does not have yet, each drawn in its place
 *   before the song it comes before.
 * @param hasHeading - Whether to name the columns above the songs, for a page that is the list.
 * @param isAlwaysVirtual - Whether to draw only the rows in view however few there are, for a list
 *   that grows as it is scrolled, so it is not swapped for another as it passes the length where a
 *   list starts being drawn that way — which would throw the page back to its top.
 *
 * A long list draws only the songs near the screen, and cannot be dragged into a new order; its
 * songs still move up and down from their menus.
 */
const TrackList = ({
  label,
  tracks,
  onPlay,
  showsAlbum = true,
  showsArtwork = false,
  numbering = "position",
  onRemove,
  onUnlink,
  onMove,
  onReorder,
  missing = [],
  hasHeading = false,
  isAlwaysVirtual = false,
}: TrackListProps) => {
  const { state, player } = useMusicPlayer();
  const { open } = useMusicNavigation();
  const favourites = useFavourites(useWatchingProfile());
  const playingId = state.current?.id ?? null;
  const { containerRef, rect, follow, clear } = useSlidingHighlight();
  const maySongs = useMayRequestSongs();
  const [order, setOrder] = useState<number[]>(() => tracks.map((_, index) => index));
  const draggedRef = useRef<number | null>(null);

  const [sorting, setSorting] = useState<SortingState>([]);
  const rows = useMemo(() => tracks.map((track, index) => ({ index, track })), [tracks]);
  const table = useTable({
    features: trackListFeatures,
    data: rows,
    columns: trackListColumns,
    state: { sorting },
    onSortingChange: (next) => {
      setSorting(typeof next === "function" ? next(sorting) : next);
    },
  });
  const isSorted = sorting.length > 0;
  const columns = trackRowColumns(
    showsAlbum,
    missing.some((song) => song.onChoose !== undefined),
  );
  const sortedIndices = table.getRowModel().rows.map((row) => row.original.index);

  const tracksKey = tracks.map((track) => track.id).join(",");
  const isLong = isAlwaysVirtual || tracks.length > LONG_LIST;
  const isDraggable = onReorder !== undefined && missing.length === 0 && !isLong && !isSorted;
  const sequence: (
    | { kind: "track"; index: number }
    | { kind: "missing"; song: TrackListMissingSong }
  )[] = isLong
    ? [
        ...sortedIndices.flatMap((index) => [
          ...(isSorted ? [] : missing.filter((song) => song.before === index)).map((song) => ({
            kind: "missing" as const,
            song,
          })),
          { kind: "track" as const, index },
        ]),
        ...missing
          .filter((song) => isSorted || song.before >= tracks.length)
          .map((song) => ({ kind: "missing" as const, song })),
      ]
    : [];
  const missingRow = (song: TrackListMissingSong) => (
    <MissingSongRow
      key={song.key}
      number={song.before + missing.indexOf(song) + 1}
      coverUrl={song.coverUrl}
      seconds={song.seconds ?? null}
      previewUrl={song.previewUrl ?? null}
      title={song.title}
      artist={song.artist}
      album={song.album}
      showsAlbum={showsAlbum}
      showsArtwork={showsArtwork}
      columns={columns}
      asksForTheSong={maySongs}
      isRequested={song.isRequested ?? false}
      onChoose={song.onChoose}
      onRemove={song.onRemove}
      onFind={song.onFind}
      onBlock={song.onBlock}
      onArtist={song.onArtist}
      onAlbum={song.onAlbum}
    />
  );

  useEffect(() => {
    setOrder(tracksKey === "" ? [] : tracksKey.split(",").map((_, index) => index));
  }, [tracksKey]);

  const shown = isSorted ? sortedIndices : order;

  const sortedBy = (id: string, heading: ReactNode, className: string, named?: string) => {
    const column = table.getColumn(id);
    const direction = column?.getIsSorted() ?? false;

    return (
      <span className={className}>
        <Button
          variant="plain"
          morph={false}
          tooltip={false}
          {...(named === undefined ? {} : { "aria-label": named })}
          className={cn(
            "gap-1 [font-size:inherit] pointer-fine:hover:text-text",
            direction === false ? "" : "text-text",
          )}
          onClick={() => {
            column?.toggleSorting();
          }}
        >
          {heading}
          {direction === "asc" ? (
            <Icon of={ArrowUpIcon} size={12} />
          ) : direction === "desc" ? (
            <Icon of={ArrowDownIcon} size={12} />
          ) : null}
        </Button>
      </span>
    );
  };

  const cellsOf = (index: number, position: number) => {
    const track = tracks[index];

    if (track === undefined) {
      return null;
    }

    const isCurrent = track.id === playingId;
    const isLiked = favourites.isKept(track.id);
    const number =
      numbering === "track"
        ? (track.trackNumber ?? position + 1)
        : position + 1 + missing.filter((song) => song.before <= index).length;

    return (
      <>
        <span className="relative flex size-8 items-center justify-center text-sm tabular-nums text-muted">
          <span
            className={cn(
              "group-hover:opacity-0 group-has-[:focus-visible]:opacity-0",
              isCurrent ? "text-text" : "",
            )}
          >
            {isCurrent && state.isPlaying ? (
              <Equaliser label={t("common.playing")} />
            ) : (
              number.toString()
            )}
          </span>

          <Button
            variant="plain"
            morph={false}
            icon={isCurrent && state.isPlaying ? PauseFilledIcon : PlayFilledIcon}
            label={
              isCurrent && state.isPlaying
                ? t("common.pauseTitle", { title: track.title })
                : t("common.playTitle", { title: track.title })
            }
            tooltip={false}
            shape="pill"
            className="absolute inset-0 size-auto text-text opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
            onClick={() => {
              if (isCurrent && state.isPlaying) {
                player.pause();

                return;
              }

              onPlay(index);
            }}
          />
        </span>

        <span className="flex min-w-0 items-center gap-3">
          {showsArtwork ? (
            <MusicArtwork
              src={track.album.hasArtwork ? albumArtworkUrl(track.album.id) : null}
              label={track.album.title}
              shape="row"
              className="size-10"
            />
          ) : null}

          <span className="flex min-w-0 flex-col">
            <Button
              variant="plain"
              morph={false}
              tooltip={false}
              className={cn(
                "block min-w-0 truncate text-start text-[0.9375rem] [&>.v-btn-text]:inline",
                isCurrent ? "font-bold text-text" : "font-medium text-text",
              )}
              onClick={() => {
                onPlay(index);
              }}
            >
              {track.title}
            </Button>

            <span className="flex min-w-0 flex-wrap items-center gap-x-1 text-[0.8125rem] text-muted">
              {track.isExplicit ? <ExplicitMark className="me-0.5" /> : null}

              {track.isLossless ? (
                <span className="me-1 rounded-mark bg-wash px-1 text-[0.625rem] font-semibold uppercase tracking-wide">
                  {t("common.lossless")}
                </span>
              ) : null}

              {track.artists.map((artist, at) => (
                <span key={artist.id} className="truncate">
                  <Button
                    variant="plain"
                    morph={false}
                    tooltip={false}
                    className="[font-size:inherit] pointer-fine:hover:underline"
                    onClick={() => {
                      open({ kind: "artist", id: artist.id });
                    }}
                  >
                    {artist.name}
                  </Button>
                  {at < track.artists.length - 1 ? "," : ""}
                </span>
              ))}
            </span>
          </span>
        </span>

        {showsAlbum ? (
          <span className="hidden min-w-0 truncate text-[0.8125rem] text-muted md:block">
            <Button
              variant="plain"
              morph={false}
              tooltip={false}
              className="block max-w-full truncate [font-size:inherit] pointer-fine:hover:underline [&>.v-btn-text]:inline"
              onClick={() => {
                open({ kind: "album", id: track.album.id });
              }}
            >
              {track.album.title}
            </Button>
          </span>
        ) : null}

        <Button
          variant="plain"
          morph={false}
          pressed={isLiked}
          aria-label={
            isLiked
              ? t("common.unlikeTitle", { title: track.title })
              : t("common.likeTitle", { title: track.title })
          }
          tooltip={false}
          className={cn(
            "size-8 justify-self-end rounded-full transition-opacity",
            isLiked
              ? "text-text"
              : "text-muted opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
          )}
          onClick={() => {
            favourites.toggle(track.id);
          }}
        >
          <KeepHeart isKept={isLiked} size={16} />
        </Button>

        <span className="text-end text-sm tabular-nums text-muted">
          {formatDuration(track.durationSeconds)}
        </span>

        <TrackMenu
          track={track}
          className="opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100"
          {...(onRemove === undefined
            ? {}
            : {
                onRemove: () => {
                  onRemove(index);
                },
              })}
          {...(onUnlink === undefined
            ? {}
            : {
                onUnlink: () => {
                  onUnlink(index);
                },
              })}
          {...(onMove === undefined || position === 0
            ? {}
            : {
                onMoveUp: () => {
                  onMove(index, "up");
                },
              })}
          {...(onMove === undefined || position === tracks.length - 1
            ? {}
            : {
                onMoveDown: () => {
                  onMove(index, "down");
                },
              })}
        />
      </>
    );
  };

  return (
    <div ref={containerRef} className="relative" onPointerMove={follow} onPointerLeave={clear}>
      {hasHeading ? (
        <div className={cn(TRACK_HEADING, columns)}>
          {sortedBy("position", "#", "flex size-8 items-center justify-center")}
          {sortedBy("title", t("common.title"), "")}
          {showsAlbum ? sortedBy("album", t("common.album"), "hidden md:flex") : null}
          <span className="w-4" />
          {sortedBy(
            "duration",
            <Icon of={ClockIcon} size={14} />,
            "flex justify-end",
            t("common.duration"),
          )}
          <span className="w-8" />
        </div>
      ) : null}

      <HoverHighlight rect={rect} />

      {isLong ? (
        <VirtualGrid
          label={label}
          count={sequence.length}
          leastCardWidth={ONE_ACROSS}
          rowHeight={showsArtwork ? 56 : 52}
          gap={0}
        >
          {(at) => {
            const entry = sequence[at];

            if (entry === undefined) {
              return null;
            }

            if (entry.kind === "missing") {
              return missingRow(entry.song);
            }

            return (
              <div
                key={entry.index}
                role="listitem"
                data-highlight
                className={cn(
                  "group relative grid items-center gap-3 rounded-tile px-3 py-2",
                  SONG_SEPARATOR,
                  columns,
                )}
                onDoubleClick={() => {
                  onPlay(entry.index);
                }}
              >
                {cellsOf(entry.index, entry.index)}
              </div>
            );
          }}
        </VirtualGrid>
      ) : (
        <Reorder.Group
          as="ol"
          axis="y"
          aria-label={label}
          values={shown}
          onReorder={setOrder}
          className="flex flex-col"
        >
          {shown.map((index) => {
            const position = shown.indexOf(index);

            return (
              <Fragment key={index}>
                {isSorted ? null : missing.filter((song) => song.before === index).map(missingRow)}
                <Reorder.Item
                  as="li"
                  value={index}
                  dragListener={isDraggable}
                  data-highlight
                  onDragStart={() => {
                    draggedRef.current = index;
                  }}
                  onDragEnd={() => {
                    const from = draggedRef.current;

                    draggedRef.current = null;

                    if (from !== null && onReorder !== undefined) {
                      onReorder(from, order.indexOf(from));
                    }
                  }}
                  className={cn(
                    "group relative grid items-center gap-3 rounded-tile px-3 py-2",
                    SONG_SEPARATOR,
                    isDraggable ? "cursor-grab active:cursor-grabbing" : "",
                    columns,
                  )}
                  onDoubleClick={() => {
                    onPlay(index);
                  }}
                >
                  {cellsOf(index, position)}
                </Reorder.Item>
              </Fragment>
            );
          })}
          {missing.filter((song) => isSorted || song.before >= tracks.length).map(missingRow)}
        </Reorder.Group>
      )}
    </div>
  );
};

TrackList.displayName = "TrackList";

export { TrackList };
