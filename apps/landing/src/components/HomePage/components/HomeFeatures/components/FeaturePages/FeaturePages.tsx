import { useState } from "react";
import { RouterContextProvider } from "@tanstack/react-router";
import { cn } from "@ValenceUI/cn";
import { buildRouter } from "@ValenceScreens/routes/buildRouter";
import { shellContext } from "@ValenceClient/shell/shellContext";
import { aShell } from "@ValenceClient/testing/aShell";
import { FEATURE_PAGES } from "@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeaturePages/FEATURE_PAGES";
import { OVER_THE_WINDOW } from "@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeaturePages/OVER_THE_WINDOW";
import { HOME_FEATURES } from "@ValenceLanding/components/HomePage/components/HomeFeatures/HOME_FEATURES";
import type { FeaturePagesProps } from "@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeaturePages/FeaturePages.types";

/**
 * The app's own page for each kind of thing Valence does, laid over one another and each drawn once
 * it is first shown, the one shown fading in over the rest as it changes and the rest left undrawn.
 *
 * @param shown - The kind whose page shows.
 * @param isAlone - Whether only the shown page is drawn, for a window that never changes.
 */
const FeaturePages = ({ shown, isAlone = false }: FeaturePagesProps) => {
  const [router] = useState(buildRouter);
  const [shell] = useState(() => aShell());
  const [visited, setVisited] = useState<ReadonlySet<string>>(() => new Set([shown]));

  if (!visited.has(shown)) {
    setVisited(new Set([...visited, shown]));
  }

  return (
    <RouterContextProvider router={router}>
      <shellContext.Provider value={shell}>
        <div className="grid">
          <div
            aria-hidden
            className={cn(
              "fixed inset-0 z-[49] bg-[var(--color-surface)] transition-opacity duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
              OVER_THE_WINDOW.has(shown) ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          />
          {HOME_FEATURES.filter((feature) =>
            isAlone ? feature.id === shown : visited.has(feature.id),
          ).map((feature) => {
            const Page = FEATURE_PAGES[feature.id];

            return (
              <div
                key={feature.id}
                aria-hidden={feature.id !== shown}
                className={cn(
                  OVER_THE_WINDOW.has(feature.id) ? "relative z-50" : null,
                  "col-start-1 row-start-1 transition-[opacity,visibility] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
                  feature.id === shown ? "visible opacity-100" : "invisible opacity-0",
                )}
              >
                <Page />
              </div>
            );
          })}
        </div>
      </shellContext.Provider>
    </RouterContextProvider>
  );
};

FeaturePages.displayName = "FeaturePages";

export { FeaturePages };
