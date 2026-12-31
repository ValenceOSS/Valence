import { useState } from "react";
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import type { RoutedAtProps } from "@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeaturePages/components/RoutedAt/RoutedAt.types";

/**
 * One of the app's own pages at one of its addresses, whatever the landing's own address is, so a
 * page that reads where it is finds itself there, without ever scrolling the landing.
 *
 * @param path - The route the page answers, such as `/admin/$panel`.
 * @param at - The address to show it at.
 * @param Page - The page.
 */
const RoutedAt = ({ path, at, Page }: RoutedAtProps) => {
  const [router] = useState(() => {
    const root = createRootRoute({ component: Outlet });

    return createRouter({
      routeTree: root.addChildren([
        createRoute({ getParentRoute: () => root, path, component: Page }),
      ]),
      history: createMemoryHistory({ initialEntries: [at] }),
      scrollRestoration: () => false,
    });
  });

  return <RouterProvider router={router} />;
};

RoutedAt.displayName = "RoutedAt";

export { RoutedAt };
