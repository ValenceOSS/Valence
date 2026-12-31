import { useCallback, useEffect, useState } from "react";
import { GlassTabBar, GlassTabButton } from "expo-glass-tabs";
import { setMinimized, useMinimizeState } from "expo-glass-tabs/build/minimize-context";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { ATabFace } from "@ValenceMobile/components/TheTabs/components/ATabFace/ATabFace";
import { TABS_FOLLOW_SCROLLING } from "@ValenceMobile/components/TheTabs/TABS_FOLLOW_SCROLLING";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import { DRAWN_LARGER } from "@ValenceMobile/platform/DRAWN_LARGER";
import { TABS_AT_MOST } from "@ValenceMobile/components/TheTabs/TABS_AT_MOST";
import type { AGlassTabsProps } from "@ValenceMobile/components/TheTabs/components/AGlassTabs/AGlassTabs.types";

const EXPANDED_NEAR_THE_TOP = 24;

const TURNS_AFTER = 3;

const FADED_BY = 0.62;

const FACE_SIDE = 24;

/**
 * The tabs along the foot of the screen, drawn by expo-glass-tabs: a floating pill of liquid glass,
 * or a solid one where the phone has none, whose lens slides to the tab showing, which can be
 * scrubbed along with a finger and a tick at each tab, and which tucks in to its icons alone as a
 * page scrolls down and comes back out as it scrolls up or reaches its top, with the page blurring
 * away beneath it. On a screen wider than a large phone it keeps to a large phone's width, in the
 * middle, as the system's own bar does, rather than spreading its few tabs across the whole width.
 *
 * Behind it the page blurs away towards the foot of the screen as one blur faded out at its top,
 * rather than the library's own, which stacks thin blurs whose edges show as bands across whatever
 * sits just above the bar.
 *
 * The library draws each tab's icon twice, faded and lit, and fades the lit one in over the other;
 * a face is drawn in the faded one alone, which is always showing, since a face carried in from the
 * screen somebody signed in on shows in one place only and would otherwise land in the lit one,
 * unseen until its tab is chosen. What it draws keeps to the bar's own sizes, on a tablet too,
 * since the bar itself is not drawn larger.
 *
 * The pages report how far they have scrolled through `TABS_FOLLOW_SCROLLING` rather than through
 * the library's own hook, which only a Reanimated scroll view can use; the rule for when it tucks
 * in is the library's. Changing tab brings it back out.
 *
 * @param tabs - The parts there are.
 * @param value - Which one is showing.
 * @param onSelect - Told which one somebody chose, by a press or by letting go of a scrub.
 * @param onMeasure - Told how much of the foot of the screen the bar takes up, safe area and all.
 * @param children - The part showing, which scrolls beneath it.
 */
const AGlassTabs = ({ tabs, value, onSelect, onMeasure, children }: AGlassTabsProps) => {
  const colours = useTheColours();
  const minimized = useMinimizeState();
  const [lastScrolledTo] = useState(() => new Map([["at", 0]]));

  useEffect(() => {
    setMinimized(minimized, 0);
  }, [value, minimized]);

  const followScrolling = useCallback(
    (scrolledTo: number) => {
      const was = lastScrolledTo.get("at") ?? 0;
      const moved = scrolledTo - was;

      lastScrolledTo.set("at", scrolledTo);

      if (scrolledTo < EXPANDED_NEAR_THE_TOP) {
        setMinimized(minimized, 0);
      } else if (moved > TURNS_AFTER) {
        setMinimized(minimized, 1);
      } else if (moved < -TURNS_AFTER) {
        setMinimized(minimized, 0);
      }
    },
    [lastScrolledTo, minimized],
  );

  const faded = withAlpha(colours.text, FADED_BY);

  return (
    <>
      <TABS_FOLLOW_SCROLLING.Provider value={followScrolling}>
        {children}
      </TABS_FOLLOW_SCROLLING.Provider>

      <GlassTabBar
        hasEdgeBlur={false}
        widest={TABS_AT_MOST}
        onIndexSelected={(index) => {
          const chosen = tabs[index];

          if (chosen !== undefined) {
            onSelect(chosen.id);
          }
        }}
        theme={{
          activeTint: colours.text,
          inactiveTint: faded,
          highlight: withAlpha(colours.text, 0.14),
          glassTint: "transparent",
          solidFallback: withAlpha(colours.surfaceRaised, 0.96),
        }}
        onLayout={({ nativeEvent }) => {
          onMeasure(nativeEvent.layout.height);
        }}
      >
        {tabs.map((tab, index) => (
          <GlassTabButton
            key={tab.id}
            index={index}
            isFocused={tab.id === value}
            accessibilityLabel={tab.label}
            onPress={() => {
              onSelect(tab.id);
            }}
            item={{
              name: tab.id,
              label: tab.label,
              renderIcon: ({ tint, size }) =>
                tab.face === undefined ? (
                  <Icon of={tab.icon} size={size / DRAWN_LARGER} colour={tint} />
                ) : tint === faded ? (
                  <ATabFace face={tab.face} isShowing={false} side={FACE_SIDE} isCarried />
                ) : null,
            }}
          />
        ))}
      </GlassTabBar>
    </>
  );
};

AGlassTabs.displayName = "AGlassTabs";

export { AGlassTabs };
