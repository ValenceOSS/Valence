import { Podcast } from "@keyline-icons/react-native";
import {
  FastForward as FastForwardFilled,
  Pause as PauseFilled,
  Play as PlayFilled,
  Rewind as RewindFilled,
} from "@keyline-icons/react-native/fill";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { LISTENING_CHOICES } from "@ValenceClient/books/LISTENING_CHOICES";
import { AMoodBackground } from "@ValenceMobile/components/AMoodBackground/AMoodBackground";
import { ARemotePicture } from "@ValenceMobile/components/ARemotePicture/ARemotePicture";
import { AVolumeSlider } from "@ValenceMobile/components/AVolumeSlider/AVolumeSlider";
import { AirPlayButton } from "@ValenceMobile/components/AirPlayButton/AirPlayButton";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { SCREEN_EDGE_DRAWN } from "@ValenceMobile/components/Screen/SCREEN_EDGE_DRAWN";
import { Screen } from "@ValenceMobile/components/Screen/Screen";
import { ThePlaceInTheSong } from "@ValenceMobile/components/TheMusicPlayer/components/ThePlaceInTheSong/ThePlaceInTheSong";
import { Words } from "@ValenceMobile/components/Words/Words";
import { useTheMusic } from "@ValenceMobile/hooks/useTheMusic";
import { usePictureLights } from "@ValenceMobile/hooks/usePictureLights";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { TheEpisodePlayerProps } from "@ValenceMobile/components/TheMusicPlayer/components/TheEpisodePlayer/TheEpisodePlayer.types";
import { t } from "@ValenceI18n/t";

const styles = StyleSheet.create({
  controls: { alignItems: "center", flexDirection: "row", justifyContent: "space-evenly" },
  cover: {
    alignItems: "center",
    alignSelf: "center",
    borderRadius: 12,
    justifyContent: "center",
    overflow: "hidden",
  },
  fills: { height: "100%", width: "100%" },
  foot: { gap: 14 },
  extras: { alignItems: "center", flexDirection: "row", justifyContent: "center" },
  reach: { padding: 10 },
  said: { gap: 2 },
  top: { flex: 1, gap: 20, justifyContent: "center" },
});

/**
 * The whole player for a podcast episode or a live radio station, laid out as the song player is:
 * the artwork large and lit behind, what it is and which show or station it comes from, then — for
 * an episode — where it has got to, fifteen seconds back, play and thirty on, or for a station only
 * play and pause beneath a word saying it is live, and the phone's own volume and where it plays.
 *
 * @param shown - What is playing.
 * @param onBack - Told somebody is done with it.
 */
const TheEpisodePlayer = ({ shown, onBack }: TheEpisodePlayerProps) => {
  const colours = useTheColours();
  const { width } = useWindowDimensions();
  const { player } = useTheMusic();
  const artwork = shown.artworkUrl ?? null;
  const lights = usePictureLights(artwork);
  const isLive = shown.live !== undefined && shown.live !== null;
  const side = width - SCREEN_EDGE_DRAWN * 2;

  return (
    <Screen onBack={onBack} goesBackDown behind={<AMoodBackground palette={lights} />}>
      <View style={styles.top}>
        <View
          style={[
            styles.cover,
            { backgroundColor: colours.surfaceRaised, height: side, width: side },
          ]}
        >
          {artwork === null ? (
            <Icon of={Podcast} size={64} colour={colours.textMuted} />
          ) : (
            <ARemotePicture style={styles.fills} uri={artwork} />
          )}
        </View>

        <View style={styles.said}>
          <Words size="heading" lines={2}>
            {shown.title}
          </Words>
          <Words tone="muted" lines={1}>
            {shown.artists.map((artist) => artist.name).join(", ")}
          </Words>
        </View>
      </View>

      <View style={styles.foot}>
        {isLive ? (
          <Words size="small" tone="accent" isStrong isCentred>
            {t("common.live")}
          </Words>
        ) : (
          <ThePlaceInTheSong
            title={shown.title}
            onSeek={(to) => {
              player.seek(to);
            }}
          />
        )}

        <View style={styles.controls}>
          {isLive ? null : (
            <Button
              tone="bare"
              label={t("common.backBackSecondsSeconds", {
                backSeconds: LISTENING_CHOICES.backSeconds.toString(),
              })}
              onPress={() => {
                player.seek(Math.max(shown.positionSeconds - LISTENING_CHOICES.backSeconds, 0));
              }}
            >
              <View style={styles.reach}>
                <Icon of={RewindFilled} size={32} colour={colours.text} />
              </View>
            </Button>
          )}

          <Button
            tone="bare"
            label={shown.isPlaying ? t("common.pause") : t("common.play")}
            onPress={() => {
              player.toggle();
            }}
          >
            <View style={styles.reach}>
              <Icon
                of={shown.isPlaying ? PauseFilled : PlayFilled}
                size={52}
                colour={colours.text}
              />
            </View>
          </Button>

          {isLive ? null : (
            <Button
              tone="bare"
              label={t("common.onForwardSecondsSeconds", {
                forwardSeconds: LISTENING_CHOICES.forwardSeconds.toString(),
              })}
              onPress={() => {
                player.seek(
                  Math.min(
                    shown.positionSeconds + LISTENING_CHOICES.forwardSeconds,
                    shown.durationSeconds,
                  ),
                );
              }}
            >
              <View style={styles.reach}>
                <Icon of={FastForwardFilled} size={32} colour={colours.text} />
              </View>
            </Button>
          )}
        </View>

        <AVolumeSlider />

        <View style={styles.extras}>
          <AirPlayButton />
        </View>
      </View>
    </Screen>
  );
};

TheEpisodePlayer.displayName = "TheEpisodePlayer";

export { TheEpisodePlayer };
