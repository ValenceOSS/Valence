import { StyleSheet, Text, View } from "react-native";
import {
  RotateCcw,
  RotateCw,
  Settings,
  Shuffle,
  SkipForward,
  UserSearch,
} from "@keyline-icons/react-native";
import { Pause, Play } from "@keyline-icons/react-native/fill";
import { Badges } from "@ValenceTv/components/Badges/Badges";
import { Button } from "@ValenceTv/components/Button/Button";
import { OnScreenStrip } from "@ValenceTv/screens/Player/components/OnScreenStrip/OnScreenStrip";
import { Scrubber } from "@ValenceTv/screens/Player/components/Scrubber/Scrubber";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import type { PlayerControlsProps } from "@ValenceTv/screens/Player/components/PlayerControls/PlayerControls.types";
import { t } from "@ValenceI18n/t";
import { Shade } from "@ValenceTv/components/Shade/Shade";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const SKIPS_BY = 10;

/**
 * What lies over the picture while somebody is using the remote, as the web's player lays it out:
 * at the top, what is playing with its year and its age rating beside it, and the episode beneath
 * for a programme; at the foot, the bar to scrub along, with the picture at the moment scrubbed to
 * above it, and a row of what can be done — pause or play, go back or forward ten seconds, and on
 * the right the settings and the next episode.
 *
 * The remote starts on pause or play, since that is what somebody reaching for it most often wants.
 *
 * @param title - What is playing.
 * @param year - The year it came out, where known.
 * @param rating - Its certificate and the country whose board issued it, drawn as the board's own
 *   mark where there is one, as a title's page draws it.
 * @param subtitle - Which episode it is, for a programme.
 * @param position - Where playing has reached, in seconds.
 * @param duration - How long it is, in seconds.
 * @param isPlaying - Whether it is playing.
 * @param scrubAt - Where the scrub cursor has been moved to, while scrubbing.
 * @param trickplay - The thumbnails to show while scrubbing, where there are any.
 * @param segments - The intro, recap and credits, shaded along the bar.
 * @param chapters - The chapters the file marks, broken out along the bar and named while
 *   scrubbing.
 * @param onToggle - Told to pause or play.
 * @param onSeekBy - Told to jump forward or back by some seconds.
 * @param onScrubFocus - Told when the remote lands on the bar.
 * @param onScrubBlur - Told when it leaves the bar.
 * @param onScrubPress - Told when the bar is pressed, to jump to the cursor.
 * @param onSettings - Told to open the settings: quality, sound, subtitles and speed.
 * @param onScreen - Who is in the scene and what is playing, shown above the bar while it is
 *   paused, and who to tell when somebody wants to choose one of them, where that is known.
 * @param onNext - Told to move on to the next episode, where there is one.
 * @param shuffle - Whether the episodes that follow are picked at random, and who to tell when it is
 *   pressed, for a programme with more than one episode; lit while it is on.
 * @param onTouched - Told whenever something is pressed, so the controls stay up.
 * @param screenTimeNote - How much screen time the profile watching has left, or that it is up
 *   after this, said quietly beneath the title while it is counted.
 */
const PlayerControls = ({
  title,
  year,
  rating,
  subtitle,
  position,
  duration,
  isPlaying,
  scrubAt,
  trickplay,
  segments = [],
  chapters = [],
  onToggle,
  onSeekBy,
  onScrubFocus,
  onScrubBlur,
  onScrubPress,
  onSettings,
  onScreen = null,
  onNext,
  shuffle = null,
  onTouched,
  screenTimeNote = null,
}: PlayerControlsProps) => (
  <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
    <Shade
      colors={["rgba(0,0,0,0.7)", "rgba(0,0,0,0)", "rgba(0,0,0,0)", "rgba(0,0,0,0.9)"]}
      locations={[0, 0.28, 0.5, 1]}
      flat="rgba(0,0,0,0.45)"
      style={StyleSheet.absoluteFill}
    />

    <View style={styles.top}>
      <View style={styles.titleLine}>
        <Text numberOfLines={1} style={styles.title}>
          {title}
          {year === null ? null : <Text style={styles.year}>{`  ${year.toString()}`}</Text>}
        </Text>
        {rating === null ? null : <Badges badges={[]} rating={rating} />}
      </View>

      {subtitle === null ? null : (
        <Text numberOfLines={1} style={styles.subtitle}>
          {subtitle}
        </Text>
      )}

      {screenTimeNote === null ? null : (
        <Text numberOfLines={1} style={styles.subtitle}>
          {screenTimeNote}
        </Text>
      )}
    </View>

    <View style={styles.bottom}>
      {onScreen === null || !onScreen.isPausedOnIt || scrubAt !== null ? null : (
        <OnScreenStrip now={onScreen.now} />
      )}

      <Scrubber
        position={position}
        duration={duration}
        scrubAt={scrubAt}
        trickplay={trickplay}
        segments={segments}
        chapters={chapters}
        onFocus={onScrubFocus}
        onBlur={onScrubBlur}
        onPress={onScrubPress}
      />

      <View style={styles.buttons}>
        <Button
          label={isPlaying ? t("common.pause") : t("common.play")}
          icon={isPlaying ? Pause : Play}
          variant="overlay"
          size="md"
          hasPreferredFocus
          onPress={() => {
            onTouched();
            onToggle();
          }}
        />
        <Button
          label={t("tv.player.playerControls.sKIPSBYS", { SKIPS_BY: SKIPS_BY.toString() })}
          icon={RotateCcw}
          variant="overlay"
          size="md"
          onPress={() => {
            onTouched();
            onSeekBy(-SKIPS_BY);
          }}
        />
        <Button
          label={t("tv.player.playerControls.sKIPSBYS", { SKIPS_BY: SKIPS_BY.toString() })}
          icon={RotateCw}
          variant="overlay"
          size="md"
          onPress={() => {
            onTouched();
            onSeekBy(SKIPS_BY);
          }}
        />

        <View style={styles.spring} />

        {onScreen === null ? null : (
          <Button
            label={t("common.whosOnScreen")}
            icon={UserSearch}
            variant="overlay"
            size="md"
            onPress={onScreen.onOpen}
          />
        )}
        <Button
          label={t("common.settings")}
          icon={Settings}
          variant="overlay"
          size="md"
          onPress={onSettings}
        />
        {shuffle === null ? null : (
          <Button
            label={shuffle.isOn ? t("common.stopShuffling") : t("common.shuffleEpisodes")}
            icon={Shuffle}
            variant={shuffle.isOn ? "soft" : "overlay"}
            size="md"
            onPress={() => {
              onTouched();
              shuffle.onToggle();
            }}
          />
        )}
        {onNext === null ? null : (
          <Button
            label={t("tv.player.playerControls.nextEpisode")}
            icon={SkipForward}
            variant="overlay"
            size="md"
            onPress={onNext}
          />
        )}
      </View>
    </View>
  </View>
);

PlayerControls.displayName = "PlayerControls";

const styles = StyleSheet.create({
  top: { paddingHorizontal: tokens.space.edge, paddingTop: tokens.space.xl, gap: 6 },
  titleLine: { flexDirection: "row", alignItems: "center", gap: tokens.space.md },
  title: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.heading,
    ...lineOnAndroid(tokens.type.heading),
    fontWeight: "700",
    flexShrink: 1,
  },
  year: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
    fontWeight: "500",
  },
  subtitle: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
  },
  bottom: {
    position: "absolute",
    left: tokens.space.edge,
    right: tokens.space.edge,
    bottom: tokens.space.xl,
    gap: tokens.space.md,
  },
  buttons: { flexDirection: "row", alignItems: "center", gap: tokens.space.sm },
  spring: { flex: 1 },
});

export { PlayerControls };
