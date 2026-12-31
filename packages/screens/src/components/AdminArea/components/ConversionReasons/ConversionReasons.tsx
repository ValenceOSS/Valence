import { CircleCheck as CircleCheckIcon } from "@keyline-icons/react/fill";
import { BarList } from "@ValenceScreens/components/BarList/BarList";
import { EmptyState } from "@ValenceLabs/core/components/EmptyState/EmptyState";
import { REASON_NAMES } from "@ValenceScreens/admin/REASON_NAMES";
import { t } from "@ValenceI18n/t";
import type { ConversionReasonsProps } from "@ValenceScreens/components/AdminArea/components/ConversionReasons/ConversionReasons.types";

/**
 * Why the server had to convert plays rather than send the file as it lies, most common first. The
 * conversions are what cost the machine, so these say which devices or files to look at.
 *
 * @param reasons - Each reason, and how many plays it applied to.
 */
const ConversionReasons = ({ reasons }: ConversionReasonsProps) =>
  reasons.length === 0 ? (
    <EmptyState
      size="compact"
      icon={CircleCheckIcon}
      title={t("screens.adminArea.playbackModeShare.everyPlayWentAsTheFileLies")}
    />
  ) : (
    <BarList
      label={t("screens.adminArea.playbackModeShare.whyPlaysWereConverted")}
      heading={t("screens.adminArea.playbackModeShare.whyItWasConverted")}
      valueHeading={t("screens.importWizard.importReportView.plays")}
      emptyMessage={t("screens.adminArea.playbackModeShare.everyPlayWentAsTheFileLies")}
      items={reasons.slice(0, 6).map((reason) => ({
        id: reason.code,
        label: REASON_NAMES[reason.code],
        value: reason.plays,
      }))}
    />
  );

ConversionReasons.displayName = "ConversionReasons";

export { ConversionReasons };
