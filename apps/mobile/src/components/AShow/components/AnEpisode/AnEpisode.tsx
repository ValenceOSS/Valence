import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import { Check, CircleCheck } from "@keyline-icons/react-native";
import { CircleCheck as CircleCheckFilled, Info } from "@keyline-icons/react-native/fill";
import { memo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { ARemotePicture } from "@ValenceMobile/components/ARemotePicture/ARemotePicture";
import { formatDuration } from "@ValenceCore/functions/formatDuration";
import { Button } from "@ValenceMobile/components/Button/Button";
import { ASplitButton } from "@ValenceMobile/components/ASplitButton/ASplitButton";
import { HowFar } from "@ValenceMobile/components/HowFar/HowFar";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { Words } from "@ValenceMobile/components/Words/Words";
import { EPISODE_STILL } from "@ValenceMobile/components/AShow/components/EPISODE_STILL";
import { onThisServer } from "@ValenceMobile/platform/onThisServer";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import type { AnEpisodeProps } from "@ValenceMobile/components/AShow/components/AnEpisode/AnEpisode.types";
import { t } from "@ValenceI18n/t";
import { numberedEpisodeTitle } from "@ValenceCore/functions/numberedEpisodeTitle";

const styles = StyleSheet.create({
  facts: { flex: 1, gap: 4 },
  howFar: { bottom: 0, left: 0, position: "absolute", right: 0 },
  picture: { height: "100%", width: "100%" },
  play: { flex: 1 },
  row: { alignItems: "center", flexDirection: "row", gap: 12, paddingVertical: 12 },
  seen: {
    alignItems: "center",
    borderRadius: 10,
    bottom: 6,
    height: 20,
    justifyContent: "center",
    position: "absolute",
    right: 6,
    width: 20,
  },
  whole: { alignItems: "center", flexDirection: "row", gap: 10 },
});

/**
 * One episode in a programme's list, drawn as the web's row is: its still, its name with its number
 * before it,
 * how long it runs, when it aired and how far in somebody is — a line across the still while they
 * are part way, a tick once they are through. Pressing it plays it, from where they left it; the
 * button beside it opens its own page. It is drawn again only when its own episode or how far
 * somebody is through it changes, so a programme's list is not drawn whole each time progress is
 * read.
 *
 * @param episode - The episode.
 * @param watched - How much of it has been seen, as a fraction.
 * @param resumeSeconds - Where they left it, or null where there is nowhere to carry on from.
 * @param airs - When it aired, where the catalogue says.
 * @param onWatch - Told to play it, and from where.
 * @param onLookAt - Told to open its page.
 * @param onMarkWatched - Told to mark it watched, or unwatched again where it already is.
 */
const OneEpisode = ({
  episode,
  watched,
  resumeSeconds,
  airs,
  onWatch,
  onLookAt,
  onMarkWatched,
}: AnEpisodeProps) => {
  const colours = useTheColours();
  const [isMissing, setIsMissing] = useState(false);
  const isThrough = watched >= 1;

  return (
    <View style={styles.whole}>
      <View style={styles.play}>
        <Button
          tone="bare"
          label={
            resumeSeconds === null
              ? t("common.playTitle", { title: episode.title })
              : t("common.resumeTitleFromResumeSeconds", {
                  title: episode.title,
                  resumeSeconds: formatDuration(resumeSeconds),
                })
          }
          onPress={() => {
            onWatch(episode.id, resumeSeconds ?? 0);
          }}
        >
          <View style={styles.row}>
            <View
              style={[
                EPISODE_STILL,
                { backgroundColor: colours.surfaceRaised, borderColor: colours.border },
              ]}
            >
              {!episode.hasBackdrop || isMissing ? null : (
                <ARemotePicture
                  style={styles.picture}
                  uri={onThisServer(artworkUrl(episode.id, "backdrop", { size: "small" }))}
                  onMissing={() => {
                    setIsMissing(true);
                  }}
                />
              )}

              {isThrough ? (
                <View
                  style={[styles.seen, { backgroundColor: withAlpha("#000000", 0.6) }]}
                  accessible
                  accessibilityRole="image"
                  accessibilityLabel={t("common.watched")}
                >
                  <Icon of={Check} size={12} colour="#ffffff" />
                </View>
              ) : null}

              {watched > 0 && !isThrough ? (
                <View style={styles.howFar}>
                  <HowFar
                    fraction={watched}
                    label={t("common.howFarThroughTitle", { title: episode.title })}
                  />
                </View>
              ) : null}
            </View>

            <View style={styles.facts}>
              <Words lines={1}>
                {numberedEpisodeTitle(
                  episode.title,
                  episode.episodeNumber,
                  episode.episodeNumberEnd,
                )}
              </Words>
              <Words size="small" tone="muted">
                {[
                  formatDuration(episode.durationSeconds),
                  airs === "" ? null : airs,
                  resumeSeconds === null
                    ? null
                    : t("common.durationIn", { duration: formatDuration(resumeSeconds) }),
                ]
                  .filter((part) => part !== null)
                  .join(" · ")}
              </Words>
            </View>
          </View>
        </Button>
      </View>

      <ASplitButton
        parts={[
          ...(onMarkWatched === undefined
            ? []
            : [
                {
                  icon: isThrough ? CircleCheckFilled : CircleCheck,
                  label: isThrough
                    ? t("common.markTitleAsUnwatched", { title: episode.title })
                    : t("common.markTitleAsWatched", { title: episode.title }),
                  isChosen: isThrough,
                  onPress: () => {
                    onMarkWatched(episode, !isThrough);
                  },
                },
              ]),
          {
            icon: Info,
            label: t("common.aboutTitle", { title: episode.title }),
            onPress: () => {
              onLookAt(episode.id);
            },
          },
        ]}
      />
    </View>
  );
};

const AnEpisode = memo(OneEpisode);

AnEpisode.displayName = "AnEpisode";

export { AnEpisode };
