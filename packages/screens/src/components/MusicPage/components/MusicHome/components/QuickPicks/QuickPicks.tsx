import { useState } from "react";
import {
  Heart as HeartFilledIcon,
  ListMusic as ListMusicFilledIcon,
} from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { Rail } from "@ValenceLabs/core/components/Rail/Rail";
import { MusicBackdrop } from "@ValenceScreens/components/MusicBackdrop/MusicBackdrop";
import { useMusicNavigation } from "@ValenceScreens/music/useMusicNavigation";
import type {
  QuickPick,
  QuickPicksProps,
} from "@ValenceScreens/components/MusicPage/components/MusicHome/components/QuickPicks/QuickPicks.types";
import { t } from "@ValenceI18n/t";

/**
 * What kind of thing a quick pick is, said above its name.
 *
 * @param pick - The pick.
 * @returns Its kind, in words.
 */
const kindOf = (pick: QuickPick): string =>
  pick.kind ??
  (pick.isLiked === true
    ? t("common.likedSongs2")
    : pick.to.kind === "playlist"
      ? t("common.playlist")
      : t("common.album"));

const PER_COLUMN = 3;

/**
 * Stands the picks in columns of three, read down each column and then across.
 *
 * @param picks - The picks, most wanted first.
 * @returns The columns.
 */
const columnsOf = (picks: readonly QuickPick[]): QuickPick[][] =>
  Array.from({ length: Math.ceil(picks.length / PER_COLUMN) }, (_, at) =>
    picks.slice(at * PER_COLUMN, (at + 1) * PER_COLUMN),
  );

/**
 * The few things somebody goes back to most, at the top of the music section to reach in one
 * press: their liked songs, their playlists, and the albums they played last or were added last.
 * Each is a card washed in its cover's colour, the cover at its start and its name beside it, three
 * to a column, in a row of columns turned by the dots beneath it.
 *
 * @param picks - What to show, most wanted first.
 */
const QuickPicks = ({ picks }: QuickPicksProps) => {
  const { open } = useMusicNavigation();
  const [failed, setFailed] = useState<readonly string[]>([]);

  return picks.length === 0 ? null : (
    <Rail
      title={t("screens.musicHome.section.quickPicks")}
      titleHidden
      turns="dots"
      cards="banner"
      className="[--rail-lane:var(--music-lane)] sm:[--rail-lane:var(--music-lane)]"
    >
      {columnsOf(picks).map((column) => (
        <div key={column.map((pick) => pick.key).join("|")} className="flex flex-col gap-3">
          {column.map((pick) => (
            <span
              key={pick.key}
              className="block overflow-hidden rounded-tile bg-raised shadow-[var(--shadow-raise)] ring-1 ring-line"
            >
              <Button
                variant="plain"
                morph={false}
                tooltip={false}
                className="group relative isolate flex h-18 w-full items-center justify-start overflow-hidden rounded-none p-0 text-start whitespace-normal [&>.v-btn-text]:contents"
                onClick={() => {
                  open(pick.to);
                }}
              >
                <MusicBackdrop src={pick.artworkUrl} />
                <span aria-hidden className="absolute inset-0 bg-[image:var(--pick-wash)]" />

                <span className="relative flex aspect-square h-full shrink-0 items-center justify-center overflow-hidden bg-raised text-muted">
                  {pick.artworkUrl === null || failed.includes(pick.artworkUrl) ? (
                    <Icon
                      of={pick.isLiked === true ? HeartFilledIcon : ListMusicFilledIcon}
                      size={24}
                    />
                  ) : (
                    <img
                      src={pick.artworkUrl}
                      alt=""
                      loading="lazy"
                      className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      onError={() => {
                        const gone = pick.artworkUrl;

                        if (gone !== null) {
                          setFailed((before) => [...before, gone]);
                        }
                      }}
                    />
                  )}
                </span>

                <span className="relative flex min-w-0 flex-1 flex-col gap-0.5 px-4">
                  <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-[color-mix(in_oklab,var(--on-pick)_70%,transparent)]">
                    {kindOf(pick)}
                  </span>
                  <span className="truncate text-base font-bold leading-tight text-[var(--on-pick)]">
                    {pick.label}
                  </span>
                </span>
              </Button>
            </span>
          ))}
        </div>
      ))}
    </Rail>
  );
};

QuickPicks.displayName = "QuickPicks";

export { QuickPicks };
