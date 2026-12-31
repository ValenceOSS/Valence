import { DialogStackProvider } from "@ValenceClient/dialogs/DialogStackProvider";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { Toaster } from "@ValenceUI/Toaster";
import { Toaster as LabsToaster } from "@ValenceLabs/core/components/Toaster/Toaster";
import { reloadWhenCodeIsGone } from "@ValenceLabs/core/functions/reloadWhenCodeIsGone";
import { TooltipScope } from "@ValenceUI/TooltipScope";
import { buildQueryClient } from "@ValenceClient/query/queryClient";
import { installBrowserPlatform } from "@ValenceWeb/platform/installBrowserPlatform";
import { buildRouter } from "@ValenceScreens/routes/buildRouter";
import { CrashBoundary } from "@ValenceScreens/components/CrashBoundary/CrashBoundary";
import { KeepTheLayout } from "@ValenceScreens/components/KeepTheLayout/KeepTheLayout";
import { startSpeaking } from "@ValenceClient/language/startSpeaking";
import { takeNewWords } from "@ValenceClient/language/takeNewWords";
import { fetchLanguagesInUse } from "@ValenceClient/language/fetchLanguagesInUse";
import { directionOf } from "@ValenceI18n/directionOf";
import { t } from "@ValenceI18n/t";
import { answerOtherTabs } from "@ValenceClient/profiles/answerOtherTabs";
import { settleThisLaunch } from "@ValenceClient/profiles/settleThisLaunch";
import { loadWords } from "virtual:valence-words";
import "@ValenceWeb/styles/main.css";

installBrowserPlatform();
import.meta.hot?.on("valence:words", takeNewWords);
reloadWhenCodeIsGone(window);

const LANGUAGE_WAIT_MS = 1500;

const tabs = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("valence.tabs");

const tabsChannel =
  tabs === null
    ? null
    : {
        post: (said: string) => {
          tabs.postMessage(said);
        },
        hear: (listener: (said: string) => void) => {
          const heard = (event: MessageEvent<string>) => {
            listener(typeof event.data === "string" ? event.data : "");
          };

          tabs.addEventListener("message", heard);

          return () => {
            tabs.removeEventListener("message", heard);
          };
        },
      };

const [arrived] = performance.getEntriesByType("navigation");

if (tabsChannel !== null) {
  answerOtherTabs(tabsChannel);
}

await Promise.all([
  Promise.race([
    fetchLanguagesInUse(),
    new Promise((resolve) => {
      setTimeout(resolve, LANGUAGE_WAIT_MS);
    }),
  ]),
  settleThisLaunch(
    tabsChannel,
    arrived instanceof PerformanceNavigationTiming && arrived.type === "reload",
  ),
]);

const spoken = await startSpeaking(navigator.languages, loadWords);

document.documentElement.lang = spoken;
document.documentElement.dir = directionOf(spoken);

const container = document.querySelector("#root");

if (container === null) {
  throw new Error("Root container #root is missing from index.html");
}

const answers = buildQueryClient();

const router = buildRouter();

createRoot(container).render(
  <StrictMode>
    <QueryClientProvider client={answers}>
      <DialogStackProvider>
        <TooltipScope>
          <CrashBoundary>
            <RouterProvider router={router} />
          </CrashBoundary>
          <Toaster />
          <LabsToaster label={t("common.notifications")} />
          <KeepTheLayout />
        </TooltipScope>
      </DialogStackProvider>
    </QueryClientProvider>
  </StrictMode>,
);
