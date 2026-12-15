import { useLayoutEffect, useRef, useState } from 'react';
import { AppShell } from '@ValenceScreens/components/AppShell/AppShell';
import { aboutQueries } from '@ValenceClient/query/aboutQueries';
import { ShowcaseScope } from '@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/components/ShowcaseScope/ShowcaseScope';
import { APP_WIDTH } from '@ValenceLanding/components/HomePage/components/DesktopShot/components/AppWindow/APP_WIDTH';
import type { QueryClient } from '@tanstack/react-query';
import type { AppWindowProps } from './AppWindow.types';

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
 * A Mac window drawn round the real Valence app, its traffic lights and its own top bar lit at
 * whichever place it is shown on, with whatever the caller passes drawn as the page, the app laid
 * out at desktop width and scaled down to fit.
 *
 * @param here - Which place in the app's top bar is lit.
 * @param children - The page drawn inside the app.
 */
const AppWindow = ({ here, children }: AppWindowProps) => {
  const frame = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);

  useLayoutEffect(() => {
    const element = frame.current;

    if (element === null) {
      return undefined;
    }

    const fit = () => setScale(element.clientWidth / APP_WIDTH);
    const watcher = new ResizeObserver(fit);

    fit();
    watcher.observe(element);

    return () => watcher.disconnect();
  }, []);

  return (
    <div className="flex size-full flex-col overflow-hidden rounded-[0.9rem] bg-[var(--color-background)] shadow-[0_24px_48px_color-mix(in_oklab,black_45%,transparent)] ring-1 ring-[color-mix(in_oklab,var(--color-text)_8%,transparent)]">
      <div aria-hidden className="flex h-7 shrink-0 items-center gap-2 px-3">
        <span className="size-3 rounded-full bg-[var(--mac-close)]" />
        <span className="size-3 rounded-full bg-[var(--mac-minimise)]" />
        <span className="size-3 rounded-full bg-[var(--mac-maximise)]" />
      </div>
      <div ref={frame} inert className="relative min-h-0 flex-1 overflow-hidden">
        <div
          className="absolute start-0 top-0 origin-top-left"
          style={{
            width: APP_WIDTH,
            height: `${String(100 / scale)}%`,
            transform: `scale(${String(scale)})`,
          }}
        >
          <ShowcaseScope seed={seedTheFrame}>
            <AppShell
              section={here}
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
              background={null}
            >
              {children}
            </AppShell>
          </ShowcaseScope>
        </div>
      </div>
    </div>
  );
};

AppWindow.displayName = 'AppWindow';

export { AppWindow };
