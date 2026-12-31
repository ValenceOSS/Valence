import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { SplashScreenWithBrand } from "@ValenceScreens/components/SplashScreenWithBrand/SplashScreenWithBrand";
import { t } from "@ValenceI18n/t";
import type { SplashProblemProps } from "@ValenceScreens/components/SplashProblem/SplashProblem.types";

/**
 * The splash screen saying the app can't go on: a page that stopped working, an address that leads
 * nowhere, or a server that can't be reached, rising in the mark's place with a way to try again.
 *
 * @param title - What went wrong.
 * @param detail - Why, or what to do about it.
 * @param code - What the failure is known as, set small beneath, such as 404.
 * @param icon - The mark above it, where a warning is not the right one.
 * @param action - A way elsewhere, offered beside trying again.
 * @param onTryAgain - Asked to try again.
 * @param tryingAgain - Whether that is happening now.
 * @param tryAgainLabel - What trying again is called, where it is something more particular.
 * @param tryAgainIcon - The mark on the try again button, where it does something more particular.
 */
const SplashProblem = ({
  title,
  detail,
  code,
  icon,
  action,
  onTryAgain,
  tryingAgain = false,
  tryAgainLabel = t("common.tryAgain"),
  tryAgainIcon,
}: SplashProblemProps) => (
  <SplashScreenWithBrand
    label={title}
    failure={{ title, detail }}
    isTryingAgain={tryingAgain}
    onTryAgain={onTryAgain}
    hasMark={true}
    failureView={
      <ErrorState
        size="page"
        title={title}
        detail={detail}
        code={code}
        icon={icon}
        action={action}
        onTryAgain={onTryAgain}
        tryingAgain={tryingAgain}
        tryAgainLabel={tryAgainLabel}
        tryAgainIcon={tryAgainIcon}
      />
    }
  />
);

SplashProblem.displayName = "SplashProblem";

export { SplashProblem };
