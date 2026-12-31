import { useRef, useState } from "react";
import { Alert } from "@ValenceLabs/core/components/Alert/Alert";
import { AlertDialog } from "@ValenceLabs/core/components/AlertDialog/AlertDialog";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { usePluginSurface } from "@ValenceClient/plugins/usePluginSurface";
import { PluginSurface } from "@ValenceScreens/components/PluginSurface/PluginSurface";
import type { PluginSurfaceViewProps } from "@ValenceScreens/components/PluginSurfaceView/PluginSurfaceView.types";
import { t } from "@ValenceI18n/t";

/**
 * A plugin's page or panel on the web, read from the server and kept current as somebody uses it,
 * through the same hook the phone and the television use. A press the plugin asked to have confirmed
 * is confirmed in Valence's own dialog; an address the server answers with, such as where to connect
 * an account, is opened in this window, or by the desktop app in somebody's browser, and it is only
 * ever an address on this server. A plugin that
 * cannot draw, or a press that did not work, is said in Valence's words.
 *
 * @param place - Which page or panel.
 * @param className - Extra classes for the caller's own layout.
 */
const PluginSurfaceView = ({ place, className }: PluginSurfaceViewProps) => {
  const [question, setQuestion] = useState<string | null>(null);
  const answerRef = useRef<((isSure: boolean) => void) | null>(null);

  const answer = (isSure: boolean) => {
    answerRef.current?.(isSure);
    answerRef.current = null;
    setQuestion(null);
  };

  const view = usePluginSurface(place, {
    askToConfirm: (asked) =>
      new Promise<boolean>((resolve) => {
        answerRef.current = resolve;
        setQuestion(asked);
      }),
    openOnServer: (path) => {
      window.location.assign(path);

      return Promise.resolve();
    },
  });

  if (view.isError) {
    return (
      <ErrorState
        size="compact"
        title={t("screens.pluginSurfaceView.thisPluginCouldNotDrawIts")}
        detail={t("screens.pluginSurfaceView.itMayBeTurnedOffOr")}
        tryAgainLabel={t("common.tryAgain")}
        onTryAgain={view.retry}
      />
    );
  }

  if (view.surface === undefined) {
    return <Spinner center="area" label={t("screens.pluginSurfaceView.askingThePlugin")} />;
  }

  return (
    <div className="flex flex-col gap-3">
      {view.problem === null ? null : <Alert title={view.problem} tone="error" />}

      <PluginSurface
        pluginId={place.pluginId}
        surface={view.surface}
        isActing={view.isActing}
        isPage={place.kind === "page"}
        onAct={view.act}
        {...(className === undefined ? {} : { className })}
      />

      <AlertDialog
        title={t("common.areYouSure")}
        detail={question ?? ""}
        confirmLabel={t("common.continue")}
        dismissLabel={t("common.cancel")}
        open={question !== null}
        onOpenChange={(open) => {
          if (!open) {
            answer(false);
          }
        }}
        onConfirm={() => {
          answer(true);
        }}
      />
    </div>
  );
};

PluginSurfaceView.displayName = "PluginSurfaceView";

export { PluginSurfaceView };
