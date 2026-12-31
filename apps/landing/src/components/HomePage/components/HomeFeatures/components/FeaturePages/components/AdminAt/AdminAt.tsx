import { useState } from "react";
import { AdminPage } from "@ValenceScreens/components/AdminPage/AdminPage";
import { saveAdminNavPlace } from "@ValenceScreens/navigation/adminNavPlacePreference";
import { RoutedAt } from "@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeaturePages/components/RoutedAt/RoutedAt";
import type { AdminAtProps } from "@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeaturePages/components/AdminAt/AdminAt.types";

/**
 * The app's own admin at one of its addresses, its sections along the top and laid over the whole
 * window as the app lays its admin area over everything else.
 *
 * @param at - Where in the admin it is open.
 */
const AdminAt = ({ at }: AdminAtProps) => {
  useState(() => {
    saveAdminNavPlace("top");

    return true;
  });

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <RoutedAt path="/admin/$panel" at={at} Page={AdminPage} />
    </div>
  );
};

AdminAt.displayName = "AdminAt";

export { AdminAt };
