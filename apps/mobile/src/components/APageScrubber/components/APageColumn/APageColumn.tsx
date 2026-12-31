import { useEffect, useRef, useState } from "react";
import type { ComponentRef } from "react";
import { Animated, Pressable, StyleSheet, View } from "react-native";
import type { ScrollView } from "react-native";
import { ARemotePicture } from "@ValenceMobile/components/ARemotePicture/ARemotePicture";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import { t } from "@ValenceI18n/t";
import type { APageColumnProps } from "@ValenceMobile/components/APageScrubber/components/APageColumn/APageColumn.types";

const SWELL = 1.16;

const SHRINK = 0.26;

const DIM = 0.12;

const GAP = 8;

const CAPSULE = "rgba(28, 28, 30, 0.72)";

const styles = StyleSheet.create({
  middle: { alignItems: "center", justifyContent: "center" },
  picture: { borderRadius: 10, overflow: "hidden" },
});

/**
 * A column or row of a book's pages to scrub through, for a phone with no SwiftUI to draw the
 * iPhone's: the page in the middle drawn largest inside a ring that stays put, and the rest smaller
 * and dimmer the further off they are.
 *
 * It springs to the page showing whenever that changes from outside, unless it is being dragged,
 * and says which page was left in the middle once a drag or a tap comes to rest.
 *
 * @param pictures - A small picture of every page, in the book's order.
 * @param page - The page showing.
 * @param ink - The colour of the ring.
 * @param isAcross - Whether the pages run across the bottom of the screen rather than down its side.
 * @param onPage - Told which page was left in the middle.
 * @param onScrubbing - Told which page is in the middle while a finger is still moving the pages.
 * @param style - Where the column sits.
 */
const APageColumn = ({
  pictures,
  page,
  ink,
  isAcross = false,
  onPage,
  onScrubbing,
  style,
}: APageColumnProps) => {
  const [room, setRoom] = useState({ height: 0, width: 0 });
  const length = isAcross ? room.width : room.height;
  const thickness = isAcross ? room.height : room.width;
  const capsule = Math.max(thickness - 16, 1);
  const inside = Math.max(capsule - 12, 1);
  const across = isAcross ? Math.round(inside / 1.42) : inside;
  const high = isAcross ? inside : Math.round(inside * 1.42);
  const step = (isAcross ? across : high) + GAP;
  const margin = Math.max((length - step) / 2, 0);
  const [scrolled] = useState(() => new Animated.Value(0));
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const isHeld = useRef(false);
  const centred = useRef(page);
  const underTheRing = useRef(page);

  useEffect(() => {
    const listening = scrolled.addListener(({ value }) => {
      if (!isHeld.current || step <= 0) {
        return;
      }

      const at = Math.min(pictures.length - 1, Math.max(0, Math.round(value / step)));

      if (at !== underTheRing.current) {
        underTheRing.current = at;
        onScrubbing?.(at);
      }
    });

    return () => {
      scrolled.removeListener(listening);
    };
  }, [scrolled, step, pictures.length, onScrubbing]);

  useEffect(() => {
    if (length === 0 || isHeld.current || centred.current === page) {
      return;
    }

    centred.current = page;
    list.current?.scrollTo(
      isAcross ? { x: page * step, animated: true } : { y: page * step, animated: true },
    );
  }, [page, step, length, isAcross]);

  const settle = (offset: number) => {
    isHeld.current = false;

    const at = Math.min(pictures.length - 1, Math.max(0, Math.round(offset / step)));

    if (at !== centred.current) {
      centred.current = at;
      onPage(at);
    }
  };

  return (
    <View
      style={style}
      onLayout={({ nativeEvent }) => {
        setRoom({ height: nativeEvent.layout.height, width: nativeEvent.layout.width });
      }}
    >
      {length > 0 ? (
        <>
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: CAPSULE,
                borderRadius: capsule / 2,
                ...(isAcross
                  ? { bottom: (room.height - capsule) / 2, top: (room.height - capsule) / 2 }
                  : { left: (room.width - capsule) / 2, right: (room.width - capsule) / 2 }),
              },
            ]}
          />
          <Animated.ScrollView
            ref={list}
            horizontal={isAcross}
            showsVerticalScrollIndicator={false}
            showsHorizontalScrollIndicator={false}
            snapToInterval={step}
            decelerationRate="fast"
            contentOffset={isAcross ? { x: page * step, y: 0 } : { x: 0, y: page * step }}
            contentContainerStyle={
              isAcross ? { paddingHorizontal: margin } : { paddingVertical: margin }
            }
            scrollEventThrottle={16}
            onScroll={Animated.event(
              [
                {
                  nativeEvent: {
                    contentOffset: isAcross ? { x: scrolled } : { y: scrolled },
                  },
                },
              ],
              { useNativeDriver: true },
            )}
            onScrollBeginDrag={() => {
              isHeld.current = true;
            }}
            onMomentumScrollEnd={({ nativeEvent }) => {
              settle(isAcross ? nativeEvent.contentOffset.x : nativeEvent.contentOffset.y);
            }}
          >
            {pictures.map((picture, at) => {
              const near = [at - 3, at - 1, at, at + 1, at + 3].map((one) => one * step);

              return (
                <Pressable
                  key={picture}
                  accessibilityRole="button"
                  accessibilityLabel={t("common.pageValue", { value: (at + 1).toString() })}
                  style={[
                    styles.middle,
                    isAcross
                      ? { height: room.height, width: step }
                      : { height: step, width: room.width },
                  ]}
                  onPress={() => {
                    list.current?.scrollTo(
                      isAcross
                        ? { x: at * step, animated: true }
                        : { y: at * step, animated: true },
                    );
                    settle(at * step);
                  }}
                >
                  <Animated.View
                    style={[
                      styles.picture,
                      {
                        height: high,
                        opacity: scrolled.interpolate({
                          inputRange: near,
                          outputRange: [1 - 3 * DIM, 1 - DIM, 1, 1 - DIM, 1 - 3 * DIM],
                          extrapolate: "clamp",
                        }),
                        transform: [
                          {
                            scale: scrolled.interpolate({
                              inputRange: near,
                              outputRange: [
                                SWELL - SHRINK,
                                SWELL - SHRINK,
                                SWELL,
                                SWELL - SHRINK,
                                SWELL - SHRINK,
                              ],
                              extrapolate: "clamp",
                            }),
                          },
                        ],
                        width: across,
                      },
                    ]}
                  >
                    <ARemotePicture
                      uri={picture}
                      fit="cover"
                      style={{ height: high, width: across }}
                    />
                  </Animated.View>
                </Pressable>
              );
            })}
          </Animated.ScrollView>
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.middle]}>
            <View
              style={{
                borderColor: withAlpha(ink, 0.9),
                borderRadius: 14,
                borderWidth: 2.5,
                height: high * SWELL + 10,
                width: across * SWELL + 10,
              }}
            />
          </View>
        </>
      ) : null}
    </View>
  );
};

APageColumn.displayName = "APageColumn";

export { APageColumn };
