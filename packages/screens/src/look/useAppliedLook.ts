import { useLayoutEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useOfflineMode } from "@ValenceClient/offline/useOfflineMode";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { useStoredChoice } from "@ValenceClient/shell/choices/useStoredChoice";
import { ACCENT } from "@ValenceClient/shell/choices/ACCENT";
import { TEXT_SIZE } from "@ValenceClient/shell/choices/TEXT_SIZE";
import { TRANSPARENCY } from "@ValenceClient/shell/choices/TRANSPARENCY";
import { applyLook } from "@ValenceScreens/look/applyLook";

/**
 * Keeps the document looking the way this device asked: its text size, how much it sees through,
 * and, where it asked for the profile's colour as the accent, the colour of whoever is watching,
 * following them as they change profile or colour.
 */
const useAppliedLook = (): void => {
  const { isOffline } = useOfflineMode();
  const textSize = useStoredChoice(TEXT_SIZE);
  const transparency = useStoredChoice(TRANSPARENCY);
  const accent = useStoredChoice(ACCENT);
  const watching = useQuery({
    ...profileQueries.watching(),
    enabled: accent === "profile" && !isOffline,
  }).data;
  const colour = accent === "profile" ? (watching?.colour ?? null) : null;

  useLayoutEffect(() => {
    applyLook({ textSize, transparency, accent: colour });
  }, [textSize, transparency, colour]);
};

export { useAppliedLook };
