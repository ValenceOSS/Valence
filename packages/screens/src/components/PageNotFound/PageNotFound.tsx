import { ArrowLeft as ArrowLeftIcon, Compass as CompassIcon } from "@keyline-icons/react/fill";
import { SplashProblem } from "@ValenceScreens/components/SplashProblem/SplashProblem";
import { t } from "@ValenceI18n/t";

/**
 * Where an address leads nowhere Valence knows, said on the splash screen the way a page that stopped
 * working is said, with a way back to where somebody came from and a way to the start.
 */
const PageNotFound = () => (
  <SplashProblem
    icon={CompassIcon}
    title={t("screens.pageProblem.describeProblem.thisPageCouldNotBeFound")}
    detail={t("screens.pageProblem.describeProblem.itMayHaveBeenMovedOr")}
    code="404"
    action={{
      label: t("screens.pageProblem.goToTheStart"),
      onPress: () => {
        window.location.assign("/");
      },
    }}
    tryAgainLabel={t("common.goBack")}
    tryAgainIcon={ArrowLeftIcon}
    onTryAgain={() => {
      window.history.back();
    }}
  />
);

PageNotFound.displayName = "PageNotFound";

export { PageNotFound };
