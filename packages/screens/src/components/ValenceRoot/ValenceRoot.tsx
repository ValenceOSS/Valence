import { useEffect, useRef } from "react";
import { MotionConfig } from "motion/react";
import { useOfflineMode } from "@ValenceClient/offline/useOfflineMode";
import { useQueriesHeldOffline } from "@ValenceClient/offline/useQueriesHeldOffline";
import { useAppliedTheme } from "@ValenceScreens/theme/useAppliedTheme";
import { useAppliedBrand } from "@ValenceScreens/brand/useAppliedBrand";
import { useAppliedRoundness } from "@ValenceScreens/roundness/useAppliedRoundness";
import { useAppliedPluginTheme } from "@ValenceScreens/theme/useAppliedPluginTheme";
import { useAppliedMotion } from "@ValenceScreens/motion/useAppliedMotion";
import { useAppliedLook } from "@ValenceScreens/look/useAppliedLook";
import { useLanguageFollowsTheProfile } from "@ValenceScreens/language/useLanguageFollowsTheProfile";
import { sendWatchedOffline } from "@ValenceClient/offline/watchedOffline";
import { sendListenedOffline } from "@ValenceClient/offline/listenedOffline";
import { App } from "@ValenceScreens/components/App/App";
import { OfflineApp } from "@ValenceScreens/components/OfflineApp/OfflineApp";
import { OpenInTheApp } from "@ValenceScreens/components/OpenInTheApp/OpenInTheApp";
import type { ValenceRootProps } from "@ValenceScreens/components/ValenceRoot/ValenceRoot.types";
import { useQueryClient } from "@tanstack/react-query";
import { profileQueries } from "@ValenceClient/query/profileQueries";

/**
 * Which of the two applications this is: the ordinary one, or the small one for when there is no
 * server.
 *
 * The choice is made out here rather than inside the ordinary application, and that is the whole
 * reason this exists. Deciding it further in would mean the ordinary application mounting first —
 * opening a socket, asking whether the server has been set up, asking who is watching — and every
 * one of those failing on the way to drawing something that never needed them. Choosing before any
 * of it mounts means offline costs nothing and asks nobody.
 *
 * Coming back is the moment anything watched on the aeroplane is told to the server, because it is
 * the first moment there is a server to tell.
 *
 * The chosen theme is put on the document from here, because this is the outermost thing either
 * application has in common — and from the one screen that is drawn before this exists, which is a
 * client asking which server is yours. A plugin theme somebody chose goes on after the server's
 * corners, so its own corners win while it is in force. The language follows the profile watching
 * from here too.
 *
 * @param initialTitle - What this instance is called.
 */
const ValenceRoot = ({ initialTitle }: ValenceRootProps) => {
  const { isOffline } = useOfflineMode();
  const wasOffline = useRef(isOffline);
  const cache = useQueryClient();

  useQueriesHeldOffline();

  useAppliedTheme();
  useAppliedRoundness();
  useAppliedBrand();
  useAppliedPluginTheme();
  useAppliedLook();
  useLanguageFollowsTheProfile();

  const howMuchMovement = useAppliedMotion();

  useEffect(() => {
    if (wasOffline.current && !isOffline) {
      void cache
        .fetchQuery(profileQueries.watching())
        .then(async (watching) => {
          await sendWatchedOffline(watching?.id ?? null);
          await sendListenedOffline(watching?.id ?? null);
        })
        .catch(() => undefined);
    }

    wasOffline.current = isOffline;
  }, [isOffline, cache]);

  return (
    <MotionConfig reducedMotion={howMuchMovement}>
      {isOffline ? (
        <OfflineApp title={initialTitle} />
      ) : (
        <>
          <App />
          <OpenInTheApp />
        </>
      )}
    </MotionConfig>
  );
};

ValenceRoot.displayName = "ValenceRoot";

export { ValenceRoot };
