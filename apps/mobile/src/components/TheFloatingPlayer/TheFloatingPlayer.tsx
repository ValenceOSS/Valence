import { useEffect, useMemo, useState } from "react";
import { useThePhonesMusicPlayer } from "@ValenceMobile/hooks/useThePhonesMusicPlayer";
import { useThePhonesAudiobookPlayer } from "@ValenceMobile/hooks/useThePhonesAudiobookPlayer";
import { Animated, StyleSheet, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useWhatIsHeard } from "@ValenceClient/books/useWhatIsHeard";
import { albumArtworkUrl } from "@ValenceClient/music/fetchMusic";
import { TheNowPlayingBar } from "@ValenceMobile/components/TheNowPlayingBar/TheNowPlayingBar";
import { usePrefersStillness } from "@ValenceNative/motion/usePrefersStillness";
import { usePictureLights } from "@ValenceMobile/hooks/usePictureLights";
import { useTheMusic } from "@ValenceMobile/hooks/useTheMusic";
import { DRAWN_LARGER } from "@ValenceMobile/platform/DRAWN_LARGER";
import { onThisServer } from "@ValenceMobile/platform/onThisServer";
import { SPRINGS } from "@ValenceMobile/theme/SPRINGS";
import type { TheFloatingPlayerProps } from "@ValenceMobile/components/TheFloatingPlayer/TheFloatingPlayer.types";

const ABOVE_THE_EDGE = 8;

const WIDEST = 640;

const BELOW_THE_EDGE = 140;

const MOVES = { ...SPRINGS.rise, overshootClamping: true, useNativeDriver: true } as const;

const styles = StyleSheet.create({
  place: { alignItems: "center", left: 12, position: "absolute", right: 12 },
  widest: { maxWidth: WIDEST / DRAWN_LARGER, width: "100%" },
});

/**
 * What music or book is playing: above the tabs on the library itself, and at the foot of a page of
 * the music library, so somebody browsing albums can see and stop what is playing without going
 * back. It is the one player for both, so moving between the tabs and an album slides it between
 * the two places rather than putting it away and drawing it again. It rises into place when either
 * is on top and sinks off the foot of the screen when neither is — moved, never faded, since the
 * glass it sits on draws wrongly while it fades.
 * It reads the colours of the cover of what is playing ahead of time, so the whole player rises
 * already lit in them rather than changing colour on the way up.
 *
 * @param isShown - Whether the tabs or a page of the music library is on top.
 * @param liftedBy - How much of the foot of the screen the tabs take up, where they are on top, to
 *   sit above them; nothing where a page of the music library is.
 * @param beside - Where it sits beside the tabs instead, in one row with them, where the screen is
 *   wide enough for both: there while the tabs are on top, and as wide at the foot of a page, so it
 *   slides between the two.
 * @param onOpen - Told which is being heard when somebody wants the whole player.
 */
const TheFloatingPlayer = ({ isShown, liftedBy, beside, onOpen }: TheFloatingPlayerProps) => {
  const room = useSafeAreaInsets();
  const isStill = usePrefersStillness();
  const { state } = useTheMusic();
  const bookPlayer = useThePhonesAudiobookPlayer();
  const musicPlayer = useThePhonesMusicPlayer();
  const heard = useWhatIsHeard(bookPlayer, musicPlayer);
  const track = state.current;

  usePictureLights(
    track === null || !track.album.hasArtwork
      ? null
      : onThisServer(albumArtworkUrl(track.album.id, "small")),
  );
  const isUp = isShown && heard !== null;
  const [shown] = useState(() => new Animated.Value(isUp ? 1 : 0));
  const { width } = useWindowDimensions();
  const [high, setHigh] = useState(0);
  const isBeside = beside !== null && liftedBy > 0;
  const raise =
    beside !== null && isBeside
      ? beside.middle - high / 2 - room.bottom - ABOVE_THE_EDGE
      : liftedBy > 0
        ? liftedBy - room.bottom
        : 0;
  const along =
    beside !== null && isBeside ? beside.playerFrom + beside.playerWide / 2 - width / 2 : 0;
  const [lift] = useState(() => new Animated.Value(raise));
  const [shift] = useState(() => new Animated.Value(along));
  const rising = useMemo(
    () =>
      shown.interpolate({
        inputRange: [0, 1],
        outputRange: [room.bottom + BELOW_THE_EDGE, 0],
      }),
    [shown, room.bottom],
  );

  useEffect(() => {
    if (isStill) {
      shown.setValue(isUp ? 1 : 0);

      return;
    }

    Animated.spring(shown, { ...MOVES, toValue: isUp ? 1 : 0 }).start();
  }, [isUp, isStill, shown]);

  useEffect(() => {
    if (isStill) {
      lift.setValue(raise);
      shift.setValue(along);

      return;
    }

    Animated.parallel([
      Animated.spring(lift, { ...MOVES, toValue: raise }),
      Animated.spring(shift, { ...MOVES, toValue: along }),
    ]).start();
  }, [raise, along, isStill, lift, shift]);

  return (
    <Animated.View
      pointerEvents={isUp ? "box-none" : "none"}
      onLayout={(event) => {
        setHigh(event.nativeEvent.layout.height);
      }}
      style={[
        styles.place,
        {
          bottom: room.bottom + ABOVE_THE_EDGE,
          transform: [{ translateX: shift }, { translateY: Animated.subtract(rising, lift) }],
        },
      ]}
    >
      <View style={beside === null ? styles.widest : { width: beside.playerWide }}>
        <TheNowPlayingBar onOpen={onOpen} />
      </View>
    </Animated.View>
  );
};

TheFloatingPlayer.displayName = "TheFloatingPlayer";

export { TheFloatingPlayer };
