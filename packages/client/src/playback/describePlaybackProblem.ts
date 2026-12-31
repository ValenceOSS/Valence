import { PLAYBACK_PROBLEMS } from "@ValenceContracts/schemas/PlaybackProblem";
import type {
  PlaybackProblem,
  PlaybackProblemGroup,
} from "@ValenceContracts/schemas/PlaybackProblem";
import { t } from "@ValenceI18n/t";

type DescribedProblem = {
  code: number;
  group: PlaybackProblemGroup;
  heading: string;
  line: string;
  action: "retry" | "signIn" | null;
};

const WORDS: Readonly<Record<PlaybackProblem, () => { heading: string; line: string }>> = {
  damaged: () => ({
    heading: t("client.playback.playbackProblems.damagedHeading"),
    line: t("client.playback.playbackProblems.damagedLine"),
  }),
  missing: () => ({
    heading: t("client.playback.playbackProblems.missingHeading"),
    line: t("client.playback.playbackProblems.missingLine"),
  }),
  unreadable: () => ({
    heading: t("client.playback.playbackProblems.unreadableHeading"),
    line: t("client.playback.playbackProblems.unreadableLine"),
  }),
  unsupported: () => ({
    heading: t("client.playback.playbackProblems.unsupportedHeading"),
    line: t("client.playback.playbackProblems.unsupportedLine"),
  }),
  unconvertible: () => ({
    heading: t("client.playback.playbackProblems.unconvertibleHeading"),
    line: t("client.playback.playbackProblems.unconvertibleLine"),
  }),
  unreachable: () => ({
    heading: t("client.playback.playbackProblems.unreachableHeading"),
    line: t("client.playback.playbackProblems.unreachableLine"),
  }),
  stopped: () => ({
    heading: t("client.playback.playbackProblems.stoppedHeading"),
    line: t("client.playback.playbackProblems.stoppedLine"),
  }),
  converterDown: () => ({
    heading: t("client.playback.playbackProblems.converterDownHeading"),
    line: t("client.playback.playbackProblems.tellYourAdmin"),
  }),
  streamLost: () => ({
    heading: t("client.playback.playbackProblems.streamLostHeading"),
    line: t("client.playback.playbackProblems.streamLostLine"),
  }),
  tooManyStreams: () => ({
    heading: t("client.playback.playbackProblems.tooManyStreamsHeading"),
    line: t("client.playback.playbackProblems.tooManyStreamsLine"),
  }),
  signedOut: () => ({
    heading: t("client.playback.playbackProblems.signedOutHeading"),
    line: t("client.playback.playbackProblems.signedOutLine"),
  }),
  playerBroke: () => ({
    heading: t("client.playback.playbackProblems.playerBrokeHeading"),
    line: t("client.playback.playbackProblems.playerBrokeLine"),
  }),
  unknown: () => ({
    heading: t("client.playback.playbackProblems.unknownHeading"),
    line: t("client.playback.playbackProblems.tellYourAdmin"),
  }),
  downloadMissing: () => ({
    heading: t("client.playback.playbackProblems.downloadMissingHeading"),
    line: t("client.playback.playbackProblems.downloadMissingLine"),
  }),
  sourceNotReady: () => ({
    heading: t("client.playback.playbackProblems.sourceNotReadyHeading"),
    line: t("client.playback.playbackProblems.sourceNotReadyLine"),
  }),
  sourceLimit: () => ({
    heading: t("client.playback.playbackProblems.sourceLimitHeading"),
    line: t("client.playback.playbackProblems.sourceLimitLine"),
  }),
  sourceArchive: () => ({
    heading: t("client.playback.playbackProblems.sourceArchiveHeading"),
    line: t("client.playback.playbackProblems.sourceArchiveLine"),
  }),
  sourceNoFile: () => ({
    heading: t("client.playback.playbackProblems.sourceNoFileHeading"),
    line: t("client.playback.playbackProblems.sourceNoFileLine"),
  }),
  sourceTooBig: () => ({
    heading: t("client.playback.playbackProblems.sourceTooBigHeading"),
    line: t("client.playback.playbackProblems.sourceTooBigLine"),
  }),
  sourceUnreachable: () => ({
    heading: t("client.playback.playbackProblems.sourceUnreachableHeading"),
    line: t("client.playback.playbackProblems.sourceUnreachableLine"),
  }),
  sourceNotSetUp: () => ({
    heading: t("client.playback.playbackProblems.sourceNotSetUpHeading"),
    line: t("client.playback.playbackProblems.sourceNotSetUpLine"),
  }),
};

/**
 * What a player says about something that stopped it: a heading saying briefly what is wrong, a
 * line saying what to do about it, its code, the group that picks its icon, and the one thing that
 * may help where something can, trying again for what passes and signing in for a lapsed sign-in.
 *
 * A stream an admin stopped says the reason they gave, where they gave one.
 *
 * @param problem - What stopped playing.
 * @param reason - Why an admin stopped the stream, where that is what happened and they said.
 * @returns What to show.
 */
const describePlaybackProblem = (
  problem: PlaybackProblem,
  reason: string | null = null,
): DescribedProblem => {
  const { code, group, isPassing } = PLAYBACK_PROBLEMS[problem];
  const words = WORDS[problem]();

  return {
    code,
    group,
    heading: words.heading,
    line: problem === "stopped" && reason !== null && reason !== "" ? reason : words.line,
    action: isPassing ? "retry" : problem === "signedOut" ? "signIn" : null,
  };
};

export type { DescribedProblem };

export { describePlaybackProblem };
