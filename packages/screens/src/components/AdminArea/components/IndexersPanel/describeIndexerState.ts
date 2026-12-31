import { translateMessage } from "@ValenceI18n/translateMessage";
import { t } from "@ValenceI18n/t";
import { saidWhen } from "@ValenceClient/format/saidWhen";
import { docsFor } from "@ValenceCore/functions/docsFor";
import type { Indexer } from "@ValenceContracts/schemas/Indexer";
import type { StateBadge } from "@ValenceClient/status/StateBadge";

/**
 * Says how an indexer is, as a badge and the line beneath it: resting after failing too often, and
 * why, switched off by somebody, failing and why, online, or never tried. Where searches are
 * skipping it for now, the line says until when.
 *
 * @param indexer - The indexer.
 * @param now - The time now, in milliseconds.
 * @returns The badge's words and tone, and the reason where there is one.
 */
const describeIndexerState = (indexer: Indexer, now: number = Date.now()): StateBadge => {
  const restsUntil = indexer.restsUntil ?? null;
  const skippedUntil =
    restsUntil !== null && Date.parse(restsUntil) > now ? saidWhen(restsUntil) : null;

  if (indexer.turnedOffBecause !== null) {
    const reason = translateMessage(indexer.turnedOffBecause);

    return {
      label: t("screens.indexersPanel.describeIndexerState.resting"),
      tone: "danger",
      detail:
        skippedUntil === null
          ? reason
          : t("screens.indexersPanel.describeIndexerState.reasonSkippedUntilWhen", {
              reason,
              when: skippedUntil,
            }),
      help: docsFor(indexer.lastProblemCode),
    };
  }

  if (!indexer.isEnabled) {
    return { label: t("common.off"), tone: "quiet", detail: null };
  }

  if (indexer.failures > 0) {
    const problem = indexer.lastProblem === null ? null : translateMessage(indexer.lastProblem);

    return {
      label:
        indexer.failures === 1
          ? t("screens.indexersPanel.describeIndexerState.failedOnce")
          : t("screens.indexersPanel.describeIndexerState.failedFailuresTimes", {
              failures: indexer.failures.toString(),
            }),
      tone: "warning",
      detail:
        problem === null || skippedUntil === null
          ? problem
          : t("screens.indexersPanel.describeIndexerState.problemSkippedUntilWhen", {
              problem,
              when: skippedUntil,
            }),
      help: docsFor(indexer.lastProblemCode),
    };
  }

  return indexer.capabilities === null
    ? {
        label: t("screens.indexersPanel.describeIndexerState.notTried"),
        tone: "quiet",
        detail: null,
      }
    : { label: t("common.online"), tone: "success", detail: null };
};

export { describeIndexerState };
