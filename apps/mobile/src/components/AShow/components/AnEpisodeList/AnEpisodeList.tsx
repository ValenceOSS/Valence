import { useContext, useEffect, useRef, useState } from "react";
import type { ComponentRef } from "react";
import { StyleSheet, View } from "react-native";
import { AMissingEpisode } from "@ValenceMobile/components/AShow/components/AMissingEpisode/AMissingEpisode";
import { AnEpisode } from "@ValenceMobile/components/AShow/components/AnEpisode/AnEpisode";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import { BRINGS_INTO_VIEW } from "@ValenceMobile/components/Screen/BRINGS_INTO_VIEW";
import { episodeOnTheWayOf } from "@ValenceClient/requests/episodeOnTheWayOf";
import type { AnEpisodeListProps } from "@ValenceMobile/components/AShow/components/AnEpisodeList/AnEpisodeList.types";

const AT_FIRST = 20;

const EACH_STEP = 40;

const styles = StyleSheet.create({
  divided: { borderTopWidth: StyleSheet.hairlineWidth },
});

/**
 * A season's episodes and the gaps among them, one row each with a faint line between. A long season
 * — an anime's runs to hundreds — is drawn a little at a time, the first rows at once and the rest a
 * batch a frame, so choosing it answers straight away rather than holding the screen while every row
 * is laid out. The episode somebody is to carry on from is drawn with the first rows however far down
 * the season it is, and the page is scrolled to it once it has been laid out.
 *
 * @param rows - The season laid out, gaps and all.
 * @param watchedOf - How much of an episode has been seen, as a fraction.
 * @param resumeOf - Where somebody left an episode, or nothing.
 * @param onWatch - Told to play an episode, and from where.
 * @param onLookAt - Told to open an episode's own page.
 * @param onMarkWatched - Told to mark an episode watched, or unwatched again.
 * @param goTo - The episode to scroll to, where there is one.
 * @param season - The season the rows are from, where they have one.
 * @param onTheWay - The show's episodes somebody asked for, and how far each has got.
 */
const AnEpisodeList = ({
  rows,
  watchedOf,
  resumeOf,
  onWatch,
  onLookAt,
  onMarkWatched,
  goTo = null,
  season = null,
  onTheWay = [],
}: AnEpisodeListProps) => {
  const colours = useTheColours();
  const [drawn, setDrawn] = useState(() =>
    Math.max(AT_FIRST, rows.findIndex((row) => row.episode?.id === goTo) + 1),
  );
  const bringIntoView = useContext(BRINGS_INTO_VIEW);
  const goingTo = useRef<ComponentRef<typeof View>>(null);
  const hasGone = useRef(false);

  useEffect(() => {
    if (drawn >= rows.length) {
      return undefined;
    }

    const next = requestAnimationFrame(() => {
      setDrawn((was) => was + EACH_STEP);
    });

    return () => {
      cancelAnimationFrame(next);
    };
  }, [drawn, rows.length]);

  return (
    <View>
      {rows.slice(0, drawn).map((row, place) => (
        <View
          key={row.key}
          {...(row.episode !== null && row.episode.id === goTo
            ? {
                ref: goingTo,
                onLayout: () => {
                  if (!hasGone.current && goingTo.current !== null && bringIntoView !== null) {
                    hasGone.current = true;
                    bringIntoView(goingTo.current);
                  }
                },
              }
            : {})}
          style={
            place === 0 ? null : [styles.divided, { borderTopColor: withAlpha(colours.text, 0.14) }]
          }
        >
          {row.episode === null ? (
            <AMissingEpisode
              at={row.at}
              title={row.listed?.title ?? null}
              stillUrl={row.listed?.stillUrl ?? null}
              airs={row.airs}
              onTheWay={episodeOnTheWayOf(onTheWay, season, row.at)}
            />
          ) : (
            <AnEpisode
              episode={row.episode}
              watched={watchedOf(row.episode.id)}
              resumeSeconds={resumeOf(row.episode.id)}
              airs={row.airs}
              onWatch={onWatch}
              onLookAt={onLookAt}
              onMarkWatched={onMarkWatched}
            />
          )}
        </View>
      ))}
    </View>
  );
};

AnEpisodeList.displayName = "AnEpisodeList";

export { AnEpisodeList };
