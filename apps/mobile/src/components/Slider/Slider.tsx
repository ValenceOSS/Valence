import { useCallback, useContext, useMemo, useState } from "react";
import { SHEET_HOLD } from "@ValenceMobile/components/ASheet/SHEET_HOLD";
import { PanResponder, StyleSheet, View } from "react-native";
import { DRAWN_LARGER } from "@ValenceMobile/platform/DRAWN_LARGER";
import type { GestureResponderEvent, LayoutChangeEvent } from "react-native";
import * as Haptics from "expo-haptics";
import { whereAlongTheLine } from "@ValenceMobile/components/Slider/whereAlongTheLine";
import type { SliderProps } from "@ValenceMobile/components/Slider/Slider.types";

const THUMB = 14;

const TRACK = 4;

const HELD_TRACK = 7;

const A_STEP = 10;

const styles = StyleSheet.create({
  disabled: { opacity: 0.5 },
  filled: { bottom: 0, left: 0, position: "absolute", top: 0 },
  mark: { bottom: 0, position: "absolute", top: 0 },
  notch: { bottom: 0, marginLeft: -1, position: "absolute", top: 0, width: 2 },
  room: { justifyContent: "center", paddingVertical: 14 },
  thumb: { borderRadius: THUMB, height: THUMB, position: "absolute", width: THUMB },
  track: { borderRadius: HELD_TRACK, justifyContent: "center", overflow: "hidden" },
});

/**
 * The one thing on a phone that takes a drag along a line.
 *
 * Its thumb travels between the two ends of the line rather than past them, so at either end it
 * sits wholly on the line instead of half over whatever is beside it.
 *
 * It draws three things over one another: how far the stream has been fetched, how far the viewer
 * has got, and where their thumb is. The middle one is the reason this is written rather than
 * taken off a shelf — a scrubber that cannot say what has already arrived tells somebody waiting
 * that nothing is happening.
 *
 * What it shows while a finger is down is the finger, not the film. Following the player during a
 * drag fights whoever is dragging, and a scrubber that argues is a scrubber nobody can land.
 *
 * Nothing drawn on it takes a touch, so every touch is reported against the whole line. A thumb
 * that could be touched would report a position relative to itself, which is fourteen pixels wide
 * and would read every drag as landing in the same place. Where the line begins on the screen is noted
 * as it is pressed and the finger followed from there, since Android reports a finger that has gone
 * past the line against whatever it is over instead.
 *
 * The line thickens where it is while it is held, without moving what is above and below it.
 *
 * @param label - What is being scrubbed through, for anybody who cannot see it.
 * @param value - Where the thing is now.
 * @param furthest - How far it goes.
 * @param buffered - How much of it has arrived, where that is known.
 * @param colour - How far they have got.
 * @param restColour - The rest of it.
 * @param aheadColour - What has arrived but not been watched.
 * @param onScrubbing - Told where their thumb is, as it moves.
 * @param onScrubbed - Told where they let go.
 * @param isDisabled - Whether it can be moved, which a song somebody else is in charge of cannot.
 * @param stretches - Parts of the line to shade, from and to a fraction of it — a film's intro and
 *   credits.
 * @param notches - Where to break the line, as fractions of it — where each chapter begins.
 * @param stretchColour - The shaded parts.
 * @param notchColour - The breaks.
 */
const Slider = ({
  label,
  value,
  furthest,
  buffered = 0,
  colour,
  restColour,
  aheadColour,
  onScrubbing,
  onScrubbed,
  isDisabled = false,
  stretches = [],
  notches = [],
  stretchColour = "transparent",
  notchColour = "transparent",
}: SliderProps) => {
  const [width, setWidth] = useState(0);
  const [scrubbingTo, setScrubbingTo] = useState<number | null>(null);
  const [notchesPassed] = useState(() => new Map<"now", number>());

  const hold = useCallback(
    (at: number) => {
      const passed = notches.filter((notch) => notch <= at).length;

      const was = notchesPassed.get("now");

      if (was !== undefined && passed !== was) {
        void Haptics.selectionAsync();
      }

      notchesPassed.set("now", passed);
      setScrubbingTo(at);
      onScrubbing?.(at);
    },
    [onScrubbing, notches, notchesPassed],
  );

  const letGo = useCallback(() => {
    notchesPassed.delete("now");
  }, [notchesPassed]);

  const [lineBegins] = useState(() => new Map<"across", number>());
  const holdSheet = useContext(SHEET_HOLD);
  const responder = useMemo(() => {
    const under = ({ nativeEvent }: GestureResponderEvent) =>
      whereAlongTheLine(nativeEvent.pageX - (lineBegins.get("across") ?? 0), width, furthest);

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => holdSheet === null,
      onPanResponderGrant: (event) => {
        holdSheet?.(true);
        lineBegins.set("across", event.nativeEvent.pageX - event.nativeEvent.locationX);
        hold(under(event));
      },
      onPanResponderMove: (event) => {
        hold(under(event));
      },
      onPanResponderRelease: (event) => {
        letGo();
        holdSheet?.(false);
        setScrubbingTo(null);
        onScrubbed(under(event));
      },
      onPanResponderTerminate: () => {
        letGo();
        holdSheet?.(false);
        setScrubbingTo(null);
      },
    });
  }, [width, furthest, hold, letGo, onScrubbed, holdSheet, lineBegins]);

  const showing = scrubbingTo ?? value;
  const howFar = furthest === 0 ? 0 : whereAlongTheLine(showing, furthest, 1);
  const howMuchArrived = furthest === 0 ? 0 : whereAlongTheLine(buffered, furthest, 1);
  const isHeld = scrubbingTo !== null;

  return (
    <View
      style={[styles.room, isDisabled && styles.disabled]}
      pointerEvents={isDisabled ? "none" : "auto"}
      accessible
      accessibilityState={{ disabled: isDisabled }}
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: Math.round(furthest), now: Math.round(showing) }}
      accessibilityActions={isDisabled ? [] : [{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={({ nativeEvent }) => {
        if (isDisabled) {
          return;
        }

        const step = nativeEvent.actionName === "increment" ? A_STEP : -A_STEP;

        onScrubbed(Math.min(Math.max(value + step, 0), furthest));
      }}
      onLayout={({ nativeEvent }: LayoutChangeEvent) => {
        setWidth(nativeEvent.layout.width);
      }}
      {...responder.panHandlers}
    >
      <View
        pointerEvents="none"
        style={[
          styles.track,
          {
            backgroundColor: restColour,
            height: isHeld ? HELD_TRACK : TRACK,
            marginVertical: isHeld ? (TRACK - HELD_TRACK) / 2 : 0,
          },
        ]}
      >
        <View
          style={[styles.filled, { backgroundColor: aheadColour, width: width * howMuchArrived }]}
        />
        <View style={[styles.filled, { backgroundColor: colour, width: width * howFar }]} />
        {stretches.map((stretch) => (
          <View
            key={`${stretch.from.toString()}-${stretch.to.toString()}`}
            testID="slider-stretch"
            style={[
              styles.mark,
              {
                backgroundColor: stretchColour,
                left: width * stretch.from,
                width: width * (stretch.to - stretch.from),
              },
            ]}
          />
        ))}
        {notches.map((notch) => (
          <View
            key={notch}
            testID="slider-notch"
            style={[styles.notch, { backgroundColor: notchColour, left: width * notch }]}
          />
        ))}
      </View>

      <View
        pointerEvents="none"
        style={[
          styles.thumb,
          {
            backgroundColor: colour,
            left: Math.max(width - THUMB * DRAWN_LARGER, 0) * howFar,
            transform: [{ scale: isHeld ? 1.3 : 1 }],
          },
        ]}
      />
    </View>
  );
};

Slider.displayName = "Slider";

export { Slider };
