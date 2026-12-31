import { useState } from "react";
import { ArrowRight as ArrowRightIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceUI/Button";
import { ChoiceList } from "@ValenceUI/ChoiceList";
import { Icon } from "@ValenceUI/Icon";
import { t } from "@ValenceI18n/t";
import { ImportWizard } from "@ValenceScreens/components/ImportWizard/ImportWizard";
import { ArrImportStep } from "@ValenceScreens/components/ImportWizard/components/ArrImportStep/ArrImportStep";
import { SetupStepFrame } from "@ValenceScreens/components/SetupWizard/components/SetupStepFrame/SetupStepFrame";
import type { ImportedFrom } from "@ValenceScreens/components/SetupWizard/SetupWizard.types";
import type { ImportFromStepProps } from "@ValenceScreens/components/SetupWizard/components/ImportFromStep/ImportFromStep.types";

type Stage = "choosing" | "server" | "requests";

/**
 * Whether anything comes across from another server, and if it does, the bringing across itself,
 * followed here rather than on a page of its own: Jellyfin, Emby or Plex through the whole import,
 * or only the requesting apps. Starting fresh is as good an answer as either.
 *
 * @param onBack - Told to go back a step.
 * @param onDone - Told what came across, once it has.
 */
const ImportFromStep = ({ onBack, onDone }: ImportFromStepProps) => {
  const [chosen, setChosen] = useState<ImportedFrom>("fresh");
  const [stage, setStage] = useState<Stage>("choosing");

  if (stage === "server") {
    return (
      <SetupStepFrame
        isWide
        title={t("screens.setupWizard.importStep.fromJellyfinEmbyOrPlex")}
        lead={
          <span className="flex flex-col items-start gap-3">
            {t("screens.setupWizard.importStep.nothingOnTheOldServerChanges")}
            <span className="-ms-2.5 flex flex-wrap gap-1">
              <Button
                variant="subtle"
                size="sm"
                onClick={() => {
                  setStage("choosing");
                }}
              >
                {t("screens.setupWizard.importStep.chooseAgain")}
              </Button>
              <Button
                variant="subtle"
                size="sm"
                onClick={() => {
                  onDone("fresh");
                }}
              >
                {t("screens.setupWizard.importStep.finishWithoutImporting")}
              </Button>
            </span>
          </span>
        }
      >
        <ImportWizard
          onFinished={() => {
            onDone("server");
          }}
        />
      </SetupStepFrame>
    );
  }

  if (stage === "requests") {
    return (
      <SetupStepFrame
        isWide
        title={t("screens.setupWizard.importStep.yourRequestingApps")}
        lead={t("screens.setupWizard.importStep.radarrSonarrLidarrProwlarrAndSeerr")}
      >
        <ArrImportStep
          onDone={() => {
            onDone("requests");
          }}
          onSkip={() => {
            setStage("choosing");
          }}
        />
      </SetupStepFrame>
    );
  }

  return (
    <SetupStepFrame
      title={t("screens.setupWizard.steps.importFromAnotherServer")}
      lead={t("screens.setupWizard.importStep.comingFromAnotherServer")}
      back={
        <Button variant="ghost" onClick={onBack}>
          {t("common.back")}
        </Button>
      }
      actions={
        <Button
          variant="confirm"
          size="lg"
          onClick={() => {
            if (chosen === "fresh") {
              onDone("fresh");

              return;
            }

            setStage(chosen);
          }}
        >
          {chosen === "fresh"
            ? t("screens.setupWizard.importStep.startFresh")
            : t("common.continue")}
          <Icon of={ArrowRightIcon} size={16} />
        </Button>
      }
    >
      <ChoiceList
        look="tiles"
        label={t("screens.setupWizard.steps.importFromAnotherServer")}
        value={chosen}
        onChoose={(id) => {
          setChosen(id === "server" || id === "requests" ? id : "fresh");
        }}
        choices={[
          {
            id: "fresh",
            title: t("screens.setupWizard.importStep.startFresh"),
            detail: t("screens.setupWizard.importStep.nothingToImport"),
          },
          {
            id: "server",
            title: t("screens.setupWizard.importStep.fromJellyfinEmbyOrPlex"),
            detail: t("screens.setupWizard.importStep.peopleWatchingAndLibraries"),
          },
          {
            id: "requests",
            title: t("screens.setupWizard.importStep.onlyMyRequestingApps"),
            detail: t("screens.setupWizard.importStep.radarrSonarrLidarrProwlarrAndSeerr"),
          },
        ]}
      />
    </SetupStepFrame>
  );
};

ImportFromStep.displayName = "ImportFromStep";

export { ImportFromStep };
