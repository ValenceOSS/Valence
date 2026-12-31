import { translateMessageIfAny } from "@ValenceI18n/translateMessageIfAny";
import { translateMessage } from "@ValenceI18n/translateMessage";
import { t } from "@ValenceI18n/t";
import { docsFor } from "@ValenceCore/functions/docsFor";
import { saidWhen } from "@ValenceClient/format/saidWhen";
import type { RequestsOverview } from "@ValenceContracts/schemas/Requests";
import type { RequestsHealth } from "@ValenceScreens/components/AdminArea/components/RequestsPanel/RequestsHealth.types";

const LATELY_MS = 60 * 60 * 1000;

/**
 * Says how the browser that gets past Cloudflare's check is, as a badge in the same words and
 * colours as the requests service's own row, and what went wrong where something did. The
 * browser opens only when a site asks for it and closes once none has for a while, so a browser that
 * is not running is working rather than broken; one that will not start is the fault, and says why.
 *
 * A site that fails while others get through is that site's trouble, so the solver stays online and
 * names it. Only when nothing got through in the hour before the last failure is it a warning.
 *
 * @param overview - What the server last heard from the requests service.
 * @returns The badge's words and tone, and the line to show with it.
 */
const describeRequestsSolver = (overview: RequestsOverview): RequestsHealth => {
  const solver = overview.status?.solver ?? null;

  if (solver === null) {
    return {
      label: t("common.notChecked"),
      tone: "quiet",
      detail: "",
    };
  }

  if (solver.startProblem !== null) {
    return {
      label: t("screens.requestsPanel.describeRequestsSolver.cantStart"),
      tone: "error",
      detail: t("screens.requestsPanel.describeRequestsSolver.itWouldNotStartStartProblem", {
        startProblem: translateMessage(solver.startProblem),
      }),
      help: docsFor("CloudflareCheckFailed"),
    };
  }

  if (solver.lastFailedAt !== null) {
    const isAnyThrough =
      solver.lastPassedAt !== null &&
      Date.parse(solver.lastFailedAt) - Date.parse(solver.lastPassedAt) <= LATELY_MS;
    const failedWhen = saidWhen(solver.lastFailedAt);
    const problem = translateMessageIfAny(solver.problem) ?? t("common.noReasonGiven");
    const site = solver.lastFailedSite ?? null;

    return {
      ...(isAnyThrough
        ? { label: t("common.online"), tone: "success" }
        : {
            label: t("screens.requestsPanel.describeRequestsSolver.noSitesGettingThrough"),
            tone: "warning",
          }),
      detail:
        failedWhen === null
          ? t("screens.requestsPanel.describeRequestsSolver.failedProblem", { problem })
          : site === null
            ? t("screens.requestsPanel.describeRequestsSolver.lastFailedWhenProblem", {
                when: failedWhen,
                problem,
              })
            : t("screens.requestsPanel.describeRequestsSolver.siteLastFailedWhenProblem", {
                site,
                when: failedWhen,
                problem,
              }),
      help: docsFor("CloudflareCheckFailed"),
    };
  }

  return {
    label: t("common.online"),
    tone: "success",
    detail: "",
  };
};

export { describeRequestsSolver };
