import { profileQueries } from "@ValenceClient/query/profileQueries";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useWhatIMayDo } from "@ValenceClient/session/useWhatIMayDo";
import { useShell } from "@ValenceClient/shell/useShell";
import { notificationQueries } from "@ValenceClient/query/notificationQueries";
import { viewingQueries } from "@ValenceClient/query/viewingQueries";
import {
  readGetStartedProgress,
  saveGetStartedProgress,
} from "@ValenceClient/getStarted/getStartedProgress";
import { DOCS_ADDRESS } from "@ValenceContracts/constants/DOCS_ADDRESS";
import { GetStarted } from "@ValenceScreens/components/GetStarted/GetStarted";
import { canReceivePush, subscribeToPush } from "@ValenceScreens/notifications/subscribeToPush";
import { usePlace } from "@ValenceScreens/navigation/usePlace";
import { hasSeenTour } from "@ValenceScreens/tour/tourPreference";
import { useSignInStanding } from "@ValenceScreens/passkeys/useSignInStanding";
import type { GetStartedProgress } from "@ValenceClient/getStarted/getStartedProgress";
import type {
  GetStartedSection,
  GetStartedStepStatus,
} from "@ValenceScreens/components/GetStarted/GetStarted.types";
import type { GetStartedHostProps } from "@ValenceScreens/components/GetStartedHost/GetStartedHost.types";
import { t } from "@ValenceI18n/t";

/**
 * Where a step stands: done where they have done it or the app can tell it is done, skipped where
 * they passed it over, and open otherwise.
 *
 * @param progress - How far they have got.
 * @param id - The step.
 * @param isKnownDone - Whether the app can tell it is done already.
 * @returns Where it stands.
 */
const statusOf = (
  progress: GetStartedProgress,
  id: string,
  isKnownDone = false,
): GetStartedStepStatus =>
  isKnownDone || progress.done.includes(id)
    ? "done"
    : progress.skipped.includes(id)
      ? "skipped"
      : "open";

/**
 * Shows somebody new the few things worth doing first, in a list in the corner of the app: setting
 * a picture, signing in with a passkey and keeping a favourite, then the phone app, the television,
 * watching together and notifications. A step is done once they take it, or once the app can see it
 * has been done, a passkey the account already holds among them. Only to somebody who is not an
 * administrator and has not put the list away, or been through the older welcome tour, on this
 * device, never to a kids' profile, and only while something on it is still left to do: skipping or finishing the last step
 * puts it away, as skipping them all does.
 *
 * @param accountId - Who is signed in.
 * @param name - What this Valence is called.
 */
const GetStartedHost = ({ accountId, name }: GetStartedHostProps) => {
  const { mayAdminister, isLoading } = useWhatIMayDo();
  const { watcher } = useShell();
  const { go } = usePlace();
  const standing = useSignInStanding();
  const [progress, setProgress] = useState(() => readGetStartedProgress(accountId));
  const kept = useQuery(viewingQueries.favourites(watcher?.id ?? null));
  const household = useQuery(profileQueries.list());
  const howToPush = useQuery(notificationQueries.settings());
  const pushKey = howToPush.data?.pushPublicKey ?? "";
  const isPushOn = howToPush.data?.preferences.some((one) => one.push) ?? false;
  const canPush = pushKey !== "" && canReceivePush();

  if (
    isLoading ||
    mayAdminister ||
    watcher?.isKids === true ||
    progress.isDismissed ||
    hasSeenTour(accountId)
  ) {
    return null;
  }

  const change = (patch: Partial<GetStartedProgress>) => {
    setProgress(saveGetStartedProgress(accountId, patch));
  };

  const did = (id: string) => {
    change({ done: [...new Set([...progress.done, id])] });
  };

  const sections: GetStartedSection[] = [
    {
      id: "yours",
      title: t("screens.getStarted.makeItYours"),
      steps: [
        {
          id: "picture",
          title: t("screens.getStarted.addAProfilePicture"),
          description: t("screens.getStarted.soEveryoneSeesWhoIsWatching"),
          actionLabel: t("common.chooseAPicture"),
          status: statusOf(progress, "picture", (watcher?.avatar.kind ?? "initial") !== "initial"),
          onAction: () => {
            go({ section: "account", account: "profile" });
          },
        },
        ...(watcher?.isOwner === true
          ? [
              {
                id: "people",
                title: t("screens.getStarted.addWhoWatchesWithYou"),
                description: t("screens.getStarted.everybodyGetsTheirOwnProfile"),
                actionLabel: t("screens.getStarted.addProfiles"),
                status: statusOf(progress, "people", (household.data?.profiles.length ?? 0) > 1),
                onAction: () => {
                  did("people");
                  go({ section: "account", account: "profiles" });
                },
              },
              {
                id: "passkey",
                title: t("phone.theWayIn.signInWithAPasskey"),
                description: t("screens.getStarted.yourFaceOrFingerprint"),
                actionLabel: t("common.addAPasskey"),
                status: statusOf(progress, "passkey", standing === "hasPasskey"),
                onAction: () => {
                  did("passkey");
                  go({ section: "account", account: "security" });
                },
              },
            ]
          : []),
        {
          id: "favourite",
          title: t("screens.getStarted.keepAFavourite"),
          description: t("screens.getStarted.favouritesHaveARow"),
          actionLabel: t("screens.getStarted.browseFilms"),
          status: statusOf(progress, "favourite", (kept.data?.length ?? 0) > 0),
          onAction: () => {
            go({ section: "films" });
          },
        },
      ],
    },
    {
      id: "more",
      title: t("screens.getStarted.discoverMore"),
      steps: [
        {
          id: "phone",
          title: t("screens.getStarted.getThePhoneApp"),
          description: t("screens.getStarted.watchAndDownloadOnYourPhone"),
          actionLabel: t("screens.getStarted.getTheApp"),
          status: statusOf(progress, "phone"),
          onAction: () => {
            did("phone");
            window.open(`${DOCS_ADDRESS}/use/the-phone-app`, "_blank", "noopener");
          },
        },
        ...(watcher?.isOwner === true
          ? [
              {
                id: "television",
                title: t("screens.getStarted.watchOnYourTelevision"),
                description: t("screens.getStarted.signTheTelevisionInWithACode"),
                actionLabel: t("screens.getStarted.signInATelevision"),
                status: statusOf(progress, "television"),
                onAction: () => {
                  did("television");
                  go({ section: "account", account: "devices" });
                },
              },
            ]
          : []),
        {
          id: "together",
          title: t("screens.mediaDetailDialog.watchTogether"),
          description: t("screens.getStarted.startAWatchPartyFromAnyFilm"),
          actionLabel: t("screens.getStarted.findSomethingToWatch"),
          status: statusOf(progress, "together"),
          onAction: () => {
            did("together");
            go({ section: "home" });
          },
        },
        ...(canPush
          ? [
              {
                id: "notifications",
                title: t("screens.getStarted.turnOnNotifications"),
                description: t("screens.getStarted.hearWhenSomethingArrives"),
                actionLabel: t("screens.getStarted.turnOn"),
                status: statusOf(progress, "notifications", isPushOn),
                onAction: () => {
                  void subscribeToPush(pushKey).then((isOn) => {
                    if (isOn) {
                      did("notifications");
                    }
                  });
                },
              },
            ]
          : []),
      ],
    },
  ];

  const isEverythingSettled = sections.every((section) =>
    section.steps.every((step) => step.status !== "open"),
  );

  if (isEverythingSettled) {
    return null;
  }

  return (
    <GetStarted
      title={t("screens.getStarted.getStartedWithName", { name })}
      sections={sections}
      isCollapsed={progress.isCollapsed}
      onCollapsedChange={(isCollapsed) => {
        change({ isCollapsed });
      }}
      onSkip={(id) => {
        change({ skipped: [...new Set([...progress.skipped, id])] });
      }}
      onSkipAll={() => {
        change({ isDismissed: true });
      }}
    />
  );
};

GetStartedHost.displayName = "GetStartedHost";

export { GetStartedHost };
