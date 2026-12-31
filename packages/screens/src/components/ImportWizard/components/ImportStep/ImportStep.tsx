import { useEffect, useState } from "react";
import { Alert } from "@ValenceLabs/core/components/Alert/Alert";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { cancelMediaImport } from "@ValenceClient/imports/cancelMediaImport";
import { startMediaImport } from "@ValenceClient/imports/startMediaImport";
import type { MediaImportRun } from "@ValenceContracts/schemas/MediaImport";
import { t } from "@ValenceI18n/t";
import { translateMessage } from "@ValenceI18n/translateMessage";
import { RunProgress } from "@ValenceScreens/components/ImportWizard/components/RunProgress/RunProgress";
import { useImportRun } from "@ValenceScreens/components/ImportWizard/useImportRun";
import type { ImportStepProps } from "@ValenceScreens/components/ImportWizard/components/ImportStep/ImportStep.types";

/**
 * The import itself, followed live until it is done, with a way to stop it and to carry on after a
 * stop or a failure, which picks up rather than repeats.
 *
 * @param started - The import as it started.
 * @param onFinished - Told the import once it has finished.
 */
const ImportStep = ({ started, onFinished }: ImportStepProps) => {
  const [current, setCurrent] = useState<MediaImportRun>(started);
  const run = useImportRun(current) ?? current;

  useEffect(() => {
    if (run.state === "completed") {
      onFinished(run);
    }
  }, [run, onFinished]);

  if (run.state === "importing" || run.state === "planning") {
    return (
      <RunProgress
        run={run}
        onCancel={() => {
          void cancelMediaImport(run.id).then((answer) => {
            if (answer.kind === "answered") {
              setCurrent(answer.value);
            }
          });
        }}
      />
    );
  }

  if (run.state === "completed") {
    return null;
  }

  return (
    <div className="flex flex-col gap-4">
      <Alert
        tone={run.state === "failed" ? "error" : "quiet"}
        title={
          run.failure === null
            ? t("screens.importWizard.importStep.theImportStopped")
            : translateMessage(run.failure)
        }
      >
        {t("screens.importWizard.importStep.carryingOnPicksUpWhereItStopped")}
      </Alert>

      <div className="flex">
        <Button
          variant="primary"
          morph={false}
          onClick={() => {
            void startMediaImport(run.id).then((answer) => {
              if (answer.kind === "answered") {
                setCurrent(answer.value);
              }
            });
          }}
        >
          {t("common.resume")}
        </Button>
      </div>
    </div>
  );
};

ImportStep.displayName = "ImportStep";

export { ImportStep };
