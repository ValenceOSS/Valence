import { Check as CheckIcon } from "@keyline-icons/react/fill";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import type { ReactNode } from "react";
import type { AdminSetupGuideProps } from "@ValenceScreens/components/AdminArea/components/AdminSetupGuide/AdminSetupGuide.types";
import { t } from "@ValenceI18n/t";

const CATALOGUE_KEY_PAGE = "https://www.themoviedb.org/settings/api";

/**
 * The few things a new server needs before anybody can watch anything, in the order to do them: a
 * library to read, a key to look titles up with, and a first scan to do the reading.
 *
 * The first step not yet done is picked out, so somebody arriving cold is told where to start rather
 * than left to work it out from a bare page. It disappears once all three are done, and can be put
 * away sooner by somebody who would rather set the server up their own way.
 *
 * @param hasLibrary - Whether there is a library yet.
 * @param hasCatalogueKey - Whether a metadata catalogue key has been saved.
 * @param hasScanned - Whether any library has been scanned.
 * @param isScanning - Whether a scan of everything is already running.
 * @param onAddLibrary - Told to start adding a library.
 * @param onOpenSettings - Told to open the settings, where the key goes.
 * @param onScanAll - Told to scan every library.
 * @param onHide - Told to put the guide away.
 */
const AdminSetupGuide = ({
  hasLibrary,
  hasCatalogueKey,
  hasScanned,
  isScanning = false,
  onAddLibrary,
  onOpenSettings,
  onScanAll,
  onHide,
}: AdminSetupGuideProps) => {
  if (hasLibrary && hasCatalogueKey && hasScanned) {
    return null;
  }

  const steps: {
    id: string;
    title: string;
    detail: string;
    isDone: boolean;
    actions: ReactNode;
  }[] = [
    {
      id: "library",
      title: t("common.addALibrary"),
      detail: t("screens.adminArea.adminSetupGuide.aLibraryIsAFolderOf"),
      isDone: hasLibrary,
      actions: (
        <Button variant="primary" size="sm" onClick={onAddLibrary}>
          {t("common.addLibrary")}
        </Button>
      ),
    },
    {
      id: "key",
      title: t("screens.adminArea.adminSetupGuide.addAMetadataKey"),
      detail: t("screens.adminArea.adminSetupGuide.titlesArtworkYearsAndRatingsCome"),
      isDone: hasCatalogueKey,
      actions: (
        <>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              window.open(CATALOGUE_KEY_PAGE, "_blank", "noopener,noreferrer");
            }}
          >
            {t("common.getAFreeKey")}
          </Button>

          <Button variant="ghost" size="sm" onClick={onOpenSettings}>
            {t("screens.adminArea.adminSetupGuide.enterItInSettings")}
          </Button>
        </>
      ),
    },
    {
      id: "scan",
      title: t("screens.adminArea.adminSetupGuide.scanYourLibraries"),
      detail: t("screens.adminArea.adminSetupGuide.scanningReadsWhatIsInEach"),
      isDone: hasScanned,
      actions: (
        <Button
          variant="secondary"
          size="sm"
          loading={isScanning}
          disabled={!hasLibrary}
          onClick={onScanAll}
        >
          {t("screens.adminArea.adminSetupGuide.scanAll")}
        </Button>
      ),
    },
  ];

  const next = steps.find((step) => !step.isDone)?.id;

  return (
    <Card
      label={t("screens.setupWizard.setUpValence")}
      padding="md"
      className="flex flex-col gap-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold text-text">
            {t("screens.setupWizard.setUpValence")}
          </h2>
          <p className="text-sm text-muted">
            {t("screens.adminArea.adminSetupGuide.threeStepsAndYourMediaIs")}
          </p>
        </div>

        <Button variant="ghost" size="sm" onClick={onHide}>
          {t("common.hide")}
        </Button>
      </div>

      <ol className="flex flex-col gap-2">
        {steps.map((step, index) => (
          <li
            key={step.id}
            aria-current={step.id === next ? "step" : undefined}
            className={`flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center ${
              step.id === next ? "border-line bg-wash" : "border-transparent"
            }`}
          >
            <span
              className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium ${
                step.isDone ? "bg-success/15 text-success" : "bg-raised text-muted"
              }`}
            >
              {step.isDone ? <Icon of={CheckIcon} size={14} /> : (index + 1).toString()}
            </span>

            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="flex items-center gap-2 text-sm font-medium text-text">
                {step.title}
                {step.id === next ? (
                  <Badge tone="accent" size="sm">
                    {t("screens.adminArea.adminSetupGuide.startHere")}
                  </Badge>
                ) : null}
              </span>

              <span className="text-sm text-muted">{step.detail}</span>
            </div>

            {step.isDone ? null : (
              <div className="flex shrink-0 flex-wrap gap-2">{step.actions}</div>
            )}
          </li>
        ))}
      </ol>
    </Card>
  );
};

AdminSetupGuide.displayName = "AdminSetupGuide";

export { AdminSetupGuide };
