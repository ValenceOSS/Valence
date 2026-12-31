import { useEffect, useState } from "react";
import { Button } from "@ValenceUI/Button";
import { Callout } from "@ValenceUI/Callout";
import { Dialog } from "@ValenceUI/Dialog";
import { DialogContent } from "@ValenceUI/DialogContent";
import { DialogFooter } from "@ValenceUI/DialogFooter";
import { DialogTitle } from "@ValenceUI/DialogTitle";
import { Link } from "@ValenceUI/Link";
import { Spinner } from "@ValenceUI/Spinner";
import { fetchTelemetryPreview } from "@ValenceClient/admin/fetchTelemetryPreview";
import { resetTelemetryInstallId } from "@ValenceClient/admin/resetTelemetryInstallId";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { TELEMETRY_DOCS } from "@ValenceScreens/admin/TELEMETRY_DOCS";
import { Sentence } from "@ValenceScreens/components/Sentence/Sentence";
import { t } from "@ValenceI18n/t";
import type {
  TelemetryHeldOffReason,
  TelemetryPreview,
} from "@ValenceContracts/schemas/TelemetryPreview";
import type { TelemetryPreviewDialogProps } from "@ValenceScreens/components/AdminArea/components/SettingsPanel/components/OnlineServicesCard/components/TelemetryPreviewDialog/TelemetryPreviewDialog.types";

const HELD_OFF_BECAUSE: Readonly<Record<TelemetryHeldOffReason, string>> = {
  setting: t("screens.adminArea.telemetryPreviewDialog.sharingIsTurnedOffSoNothingIsSent"),
  environment: t("common.anonymousStatisticsAreTurnedOffByTheEnvironment"),
  setup: t("screens.adminArea.telemetryPreviewDialog.nothingIsSentUntilSetupIsFinished"),
};

/**
 * The whole anonymous report this server sends once a day, exactly as it would go, read afresh each
 * time it opens, with what holds it back where something does and a way to make a new install id.
 *
 * @param isOpen - Whether the dialog is showing.
 * @param onClose - Called to close it.
 */
const TelemetryPreviewDialog = ({ isOpen, onClose }: TelemetryPreviewDialogProps) => {
  const [preview, setPreview] = useState<TelemetryPreview | null>(null);
  const [isUnreadable, setIsUnreadable] = useState(false);
  const [isMaking, setIsMaking] = useState(false);
  const [reading, setReading] = useState(0);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    let isCurrent = true;

    setIsUnreadable(false);

    void fetchTelemetryPreview().then(
      (read) => {
        if (isCurrent) {
          setPreview(read);
        }
      },
      () => {
        if (isCurrent) {
          setIsUnreadable(true);
        }
      },
    );

    return () => {
      isCurrent = false;
    };
  }, [isOpen, reading]);

  return (
    <Dialog
      label={t("screens.adminArea.telemetryPreviewDialog.whatThisServerSends")}
      isOpen={isOpen}
      onClose={onClose}
      className="sm:w-[min(40rem,92vw)]"
    >
      <DialogTitle
        title={t("screens.adminArea.telemetryPreviewDialog.whatThisServerSends")}
        detail={
          <Sentence
            words="screens.adminArea.telemetryPreviewDialog.thisIsTheWholeReportLink"
            fillings={{ link: <Link href={TELEMETRY_DOCS}>{t("common.whatIsSentAndWhy")}</Link> }}
          />
        }
      />

      <DialogContent>
        {preview === null ? (
          isUnreadable ? (
            <p role="alert" className="text-sm text-danger">
              {t("screens.adminArea.telemetryPreviewDialog.theReportCouldNotBeRead")}
            </p>
          ) : (
            <Spinner size="sm" label={t("common.loading")} isCentered />
          )
        ) : (
          <div className="flex flex-col gap-3">
            {preview.heldOffBy === null ? null : (
              <Callout tone="quiet" title={HELD_OFF_BECAUSE[preview.heldOffBy]} />
            )}

            <pre
              aria-label={t("screens.adminArea.telemetryPreviewDialog.theReport")}
              className="max-h-[50vh] overflow-auto rounded-lg border border-[var(--surface-line)] bg-[var(--surface-hover)] px-3 py-2.5 font-mono text-xs leading-relaxed text-text"
            >
              {JSON.stringify(preview.report, null, 2)}
            </pre>
          </div>
        )}
      </DialogContent>

      <DialogFooter
        lead={
          <Button
            variant="secondary"
            size="sm"
            isLoading={isMaking}
            disabled={preview === null}
            onClick={() => {
              setIsMaking(true);

              void resetTelemetryInstallId().then((answer) => {
                setIsMaking(false);

                if (
                  tellOutcome(
                    t("screens.adminArea.telemetryPreviewDialog.aNewInstallIdWasMade"),
                    answer.kind === "answered"
                      ? null
                      : t("screens.adminArea.telemetryPreviewDialog.aNewInstallIdCouldNotBeMade"),
                  )
                ) {
                  setReading((count) => count + 1);
                }
              });
            }}
          >
            {t("screens.adminArea.telemetryPreviewDialog.makeANewInstallId")}
          </Button>
        }
        confirm={{ label: t("common.done"), onChoose: onClose }}
      />
    </Dialog>
  );
};

TelemetryPreviewDialog.displayName = "TelemetryPreviewDialog";

export { TelemetryPreviewDialog };
