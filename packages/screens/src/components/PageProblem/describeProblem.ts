import { t } from "@ValenceI18n/t";
import { isNewCodeProblem } from "@ValenceScreens/components/PageProblem/isNewCodeProblem";

type ProblemWords = { headline: string; reason: string };

/**
 * Says why a page stopped in words somebody can act on, by what kind of failure it was, rather than
 * one sentence for every way a page can fall over.
 *
 * @param message - What the failure said, where it said anything.
 * @returns A headline, and the likely reason and what to do about it.
 */
const describeProblem = (message: string | null): ProblemWords => {
  if (message === t("client.query.thisAppIsNewerThanTheServer")) {
    return {
      headline: t("screens.pageProblem.describeProblem.yourServerIsOlderThanThisApp"),
      reason: message,
    };
  }

  const said = (message ?? "").toLowerCase();

  if (isNewCodeProblem(message)) {
    return {
      headline: t("screens.pageProblem.describeProblem.valenceHasBeenUpdated"),
      reason: t("screens.pageProblem.describeProblem.thisPageBelongsToAnOlder"),
    };
  }

  if (
    said.includes("failed to fetch") ||
    said.includes("networkerror") ||
    said.includes("load failed")
  ) {
    return {
      headline: t("screens.pageProblem.describeProblem.valenceCouldNotBeReached"),
      reason: t("screens.pageProblem.describeProblem.theServerMayBeRestartingOr"),
    };
  }

  if (said.includes("401") || said.includes("403") || said.includes("not allowed")) {
    return {
      headline: t("screens.pageProblem.describeProblem.youAreNotAllowedToSee"),
      reason: t("screens.pageProblem.describeProblem.askWhoeverRunsThisValenceTo"),
    };
  }

  if (said.includes("404") || said.includes("not found")) {
    return {
      headline: t("screens.pageProblem.describeProblem.thisPageCouldNotBeFound"),
      reason: t("screens.pageProblem.describeProblem.itMayHaveBeenMovedOr"),
    };
  }

  return {
    headline: t("screens.pageProblem.describeProblem.thisPageStoppedWorking"),
    reason: t("screens.pageProblem.describeProblem.somethingOnThisPageWentWrong"),
  };
};

export { describeProblem };
export type { ProblemWords };
