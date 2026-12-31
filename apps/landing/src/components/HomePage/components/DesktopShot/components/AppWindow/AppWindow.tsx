import { useLayoutEffect, useRef, useState } from "react";
import { pageScrollerContext } from "@ValenceUI/pageScrollerContext";
import { pageScrollerContext as labsPageScroller } from "@ValenceLabs/core/functions/pageScrollerContext";
import { AppShell } from "@ValenceScreens/components/AppShell/AppShell";
import { FITTED_SECTIONS } from "@ValenceScreens/components/ValenceShell/FITTED_SECTIONS";
import { ShellMood } from "@ValenceScreens/components/ValenceShell/components/ShellMood/ShellMood";
import { aboutQueries } from "@ValenceClient/query/aboutQueries";
import { ShowcaseScope } from "@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/components/ShowcaseScope/ShowcaseScope";
import { APP_WIDTH } from "@ValenceLanding/components/HomePage/components/DesktopShot/components/AppWindow/APP_WIDTH";
import { LARGEST_SCALE } from "@ValenceLanding/components/HomePage/components/DesktopShot/components/AppWindow/LARGEST_SCALE";
import { readRootScale } from "@ValenceUI/readRootScale";
import { WIDEST_APP } from "@ValenceLanding/components/HomePage/components/DesktopShot/components/AppWindow/WIDEST_APP";
import type { QueryClient } from "@tanstack/react-query";
import type { AppWindowProps } from "@ValenceLanding/components/HomePage/components/DesktopShot/components/AppWindow/AppWindow.types";

/**
 * Fills the cache with the one thing the app's frame asks the server, so the calendar shows.
 *
 * @param cache - The showcase's cache.
 */
const seedTheFrame = (cache: QueryClient): void => {
  cache.setQueryData(aboutQueries.server().queryKey, { features: [], showsCalendar: true });
};

/**
 * Does nothing, for the app's controls that a picture of it never answers.
 */
const ignore = (): void => {};

/**
 * The real Valence app, its top bar lit at whichever place it is shown on and the page passed in drawn inside, laid out at the desktop window's width and scaled to fit, or on a large screen laid out wider rather than magnified past three quarters, though never wider than a large monitor's window, its page held still whatever the landing scrolls.
 *
 * @param here - Which place in the app's top bar is lit.
 * @param children - The page drawn inside the app.
 */
const AppWindow = ({ here, children }: AppWindowProps) => {
  const frame = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const [laidOut, setLaidOut] = useState(APP_WIDTH);

  useLayoutEffect(() => {
    const element = frame.current;

    if (element === null) {
      return undefined;
    }

    const fit = () => {
      const grown = readRootScale();
      const fitted = Math.max(
        Math.min(element.clientWidth / (APP_WIDTH * grown), LARGEST_SCALE),
        element.clientWidth / (WIDEST_APP * grown),
      );

      setScale(fitted);
      setLaidOut(APP_WIDTH * grown);
      element.style.setProperty("--app-svh", `${String(element.clientHeight / fitted / 100)}px`);
    };
    const watcher = new ResizeObserver(fit);

    fit();
    watcher.observe(element);

    return () => watcher.disconnect();
  }, []);

  return (
    <div className="landing-app-face size-full overflow-hidden bg-[var(--color-surface)]">
      <div ref={frame} inert className="relative size-full overflow-hidden">
        <div
          className="absolute start-0 top-0 origin-top-left"
          style={{
            width: `${String(100 / scale)}%`,
            minWidth: laidOut,
            height: `${String(100 / scale)}%`,
            transform: `scale(${String(scale)})`,
          }}
        >
          <pageScrollerContext.Provider value={frame}>
            <labsPageScroller.Provider value={frame}>
              <ShowcaseScope seed={seedTheFrame}>
                <AppShell
                  section={here}
                  isFitted={FITTED_SECTIONS.has(here)}
                  onSectionChange={ignore}
                  isAccountOpen={false}
                  onOpenAccount={ignore}
                  onOpenAdmin={ignore}
                  isDownloadsOpen={false}
                  onOpenDownloads={ignore}
                  isSearchOpen={false}
                  onOpenSearch={ignore}
                  accountName="Marques"
                  mayRequest
                  background={<ShellMood section={here} />}
                >
                  {children}
                </AppShell>
              </ShowcaseScope>
            </labsPageScroller.Provider>
          </pageScrollerContext.Provider>
        </div>
      </div>
    </div>
  );
};

AppWindow.displayName = "AppWindow";

export { AppWindow };
