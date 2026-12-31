import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import type { Message } from "@ValenceI18n/MessageSchema";
import { toMessage } from "@ValenceI18n/toMessage";
import type { SegmentKind } from "@ValenceContracts/schemas/MediaSegment";
import type { HeldSegment } from "@ValenceServer/segments/HeldSegment";
import type { MediaProbe } from "@ValenceServer/transcoder/TranscoderClient";
import { describeFailure } from "@ValenceServer/logging/describeFailure";

type SegmentCandidate = {
  mediaId: string;
  path: string;
  probe: MediaProbe;
  durationSeconds: number;
  isComplete: boolean;
  isCreditsComplete: boolean;
};

type SegmentProvider = {
  name: string;
  detect: (
    group: SegmentCandidate[],
    onItemDone?: () => void,
    correlationId?: string,
  ) => Promise<Map<string, HeldSegment[]>>;
};

const INTRO_BOUNDS = {
  minSeconds: 10,
  maxSeconds: 180,
  maxStartFraction: 0.4,
} as const;

const CREDITS_BOUNDS = {
  minSeconds: 15,
  maxSeconds: 900,
  minStartFraction: 0.6,
  toTheEndWithinSeconds: 15,
} as const;

/**
 * Decides whether a marked stretch is plausible for what it claims to be — an intro that runs
 * twenty minutes, or a recap at the very end, is a detection gone wrong rather than an unusual
 * episode, and skipping it would lose real film.
 *
 * @param segment - The stretch found, with what it claims to be.
 * @param durationSeconds - How long the item is.
 * @returns Whether it is worth recording.
 */
const isPlausible = (
  segment: { kind: SegmentKind; startSeconds: number; endSeconds: number },
  durationSeconds: number,
): boolean => {
  const length = segment.endSeconds - segment.startSeconds;

  if (length <= 0 || segment.startSeconds < 0 || segment.endSeconds > durationSeconds + 1) {
    return false;
  }

  if (segment.kind === "intro" || segment.kind === "recap") {
    return (
      length >= INTRO_BOUNDS.minSeconds &&
      length <= INTRO_BOUNDS.maxSeconds &&
      segment.startSeconds <= durationSeconds * INTRO_BOUNDS.maxStartFraction
    );
  }

  if (segment.kind === "credits") {
    return (
      length >= CREDITS_BOUNDS.minSeconds &&
      length <= CREDITS_BOUNDS.maxSeconds &&
      segment.startSeconds >= durationSeconds * CREDITS_BOUNDS.minStartFraction
    );
  }

  return true;
};

type Detection = {
  segments: Map<string, HeldSegment[]>;
  wasAsked: boolean;
};

/**
 * Finds the intros, recaps and credits in a group of items by asking each provider in turn and
 * taking the first answer, so a cheap provider is tried before an expensive one and the expensive
 * one is only reached for what the cheap one could not place. A provider that fails is reported and
 * stepped over rather than ending the detection.
 *
 * @param providers - The providers to ask, cheapest first.
 * @param group - The items to find segments in, which are compared against each other.
 * @param onProblem - Called with a provider and what went wrong, where one fails.
 * @param onItemDone - Called as each item is finished with, for reporting progress.
 * @param correlationId - Which of the server's jobs asked for this, so the work it starts on the
 *   media service can be read back to the scan that caused it.
 * @returns What was found, by item.
 */
const resolveSegments = async (
  providers: SegmentProvider[],
  group: SegmentCandidate[],
  onProblem?: (provider: string, reason: Message) => void,
  onItemDone?: () => void,
  correlationId?: string,
): Promise<Detection> => {
  const resolved = new Map<string, HeldSegment[]>();
  const durations = new Map(group.map((item) => [item.mediaId, item.durationSeconds]));
  let answered = false;

  for (const provider of providers) {
    let found: Map<string, HeldSegment[]>;

    try {
      found = await provider.detect(group, onItemDone, correlationId);
      answered = true;
    } catch (error) {
      onProblem?.(
        provider.name,
        error instanceof Error
          ? verbatimMessage(describeFailure(error))
          : toMessage("server.segments.segmentProvider.detectionFailed"),
      );

      continue;
    }

    for (const [mediaId, segments] of found) {
      const existing = resolved.get(mediaId) ?? [];
      const kinds = new Set(existing.map((segment) => segment.kind));

      const additions = segments.filter(
        (segment) =>
          !kinds.has(segment.kind) && isPlausible(segment, durations.get(mediaId) ?? Infinity),
      );

      if (additions.length > 0) {
        resolved.set(mediaId, [...existing, ...additions]);
      }
    }
  }

  return { segments: resolved, wasAsked: answered };
};

export type { SegmentCandidate, SegmentProvider };

export { resolveSegments, isPlausible, INTRO_BOUNDS, CREDITS_BOUNDS };
