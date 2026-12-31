import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { aStillPlatform } from "@ValenceClient/platform/aStillPlatform";
import { installPlatform, platformIfAny } from "@ValenceClient/platform/installPlatform";
import { answerShowcaseFetches } from "@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/answerShowcaseFetches";
import type { ShowcaseScopeProps } from "@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/components/ShowcaseScope/ShowcaseScope.types";

/**
 * Lets the app's own components draw on the landing, with nothing behind them: a platform that keeps
 * nothing, and a still server answering what they ask, and a cache of its own that never asks the server again, filled in
 * advance with whatever the picture shows.
 *
 * @param seed - Fills the cache with what the components inside will read.
 * @param children - The app's components to draw.
 */
const ShowcaseScope = ({ seed, children }: ShowcaseScopeProps) => {
  const [cache] = useState(() => {
    if (platformIfAny() === null) {
      installPlatform(aStillPlatform());
      answerShowcaseFetches();
    }

    const made = new QueryClient({
      defaultOptions: { queries: { staleTime: Infinity, retry: false } },
    });

    seed?.(made);

    return made;
  });

  return <QueryClientProvider client={cache}>{children}</QueryClientProvider>;
};

ShowcaseScope.displayName = "ShowcaseScope";

export { ShowcaseScope };
