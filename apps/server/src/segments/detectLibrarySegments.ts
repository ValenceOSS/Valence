import { addToGroup } from "@ValenceCore/functions/addToGroup";
import type { Message } from "@ValenceI18n/MessageSchema";
import { resolveSegments } from "@ValenceServer/segments/SegmentProvider";
import type { SegmentCandidate, SegmentProvider } from "@ValenceServer/segments/SegmentProvider";
import type { SegmentService } from "@ValenceServer/segments/SegmentService";
import type { HeldSegment } from "@ValenceServer/segments/HeldSegment";
import type { SegmentOrigin } from "@ValenceContracts/schemas/SegmentMarker";

type Phase = {
  asking: SegmentProvider[];
  mark: ((mediaId: string) => Promise<void>) | undefined;
  groups: GroupedCandidate[][];
  rereads?: SegmentOrigin;
};

type GroupedCandidate = SegmentCandidate & {
  seriesId: string | null;
  seasonNumber: number | null;
  isExtra?: boolean;
  isChaptersRead?: boolean;
};

type DetectLibrarySegmentsOptions = {
  libraryId: string;
  correlationId?: string;
  chapterProviders?: SegmentProvider[];
  providers: SegmentProvider[];
  creditProviders?: SegmentProvider[];
  isChaptersOnly?: boolean;
  segments: SegmentService;
  listCandidates: (libraryId: string) => Promise<GroupedCandidate[]>;
  markChaptersRead?: (mediaId: string) => Promise<void>;
  markComplete: (mediaId: string) => Promise<void>;
  markCreditsComplete?: (mediaId: string) => Promise<void>;
  onProblem?: (provider: string, reason: Message) => void;
  onProgress?: (processed: number, total: number) => void;
  isCancelled?: () => boolean;
};

/**
 * Sorts a library's files into the groups worth comparing — episodes of the same season of the same
 * programme, which is where a shared intro would be. Comparing across programmes would be work spent
 * to find nothing, and a film has no intro or outro worth skipping, so films are left out.
 *
 * @param candidates - The library's items.
 * @returns The episodes grouped, one group per season.
 */
const groupBySeason = (candidates: GroupedCandidate[]): Map<string, GroupedCandidate[]> => {
  const groups = new Map<string, GroupedCandidate[]>();

  for (const candidate of candidates) {
    if (candidate.seriesId === null || candidate.seasonNumber === null) {
      continue;
    }

    const key = `${candidate.seriesId}:${candidate.seasonNumber.toString()}`;

    addToGroup(groups, key, candidate);
  }

  return groups;
};

/**
 * Sorts a library's files into the groups worth looking for credits in: each season together, so
 * their endings can be held against each other, and each film alone. Extras are left out.
 *
 * @param candidates - The library's items.
 * @returns The groups, seasons first.
 */
const groupForCredits = (candidates: GroupedCandidate[]): GroupedCandidate[][] => [
  ...groupBySeason(candidates).values(),
  ...candidates.filter((one) => one.seriesId === null && one.isExtra !== true).map((one) => [one]),
];

/**
 * Puts what detection just found beside everything else kept for an item, each found stretch
 * replacing only the one found the same way before, so a marker set by hand or imported is never
 * touched and comes second to nothing detection does.
 *
 * @param existing - The item's stretches now.
 * @param detected - What detection found.
 * @returns The stretches to keep.
 */
const mergeDetected = (
  existing: readonly HeldSegment[],
  detected: readonly HeldSegment[],
): HeldSegment[] => {
  const found = new Set(detected.map((segment) => `${segment.kind}:${segment.source}`));

  return [
    ...existing.filter((segment) => !found.has(`${segment.kind}:${segment.source}`)),
    ...detected,
  ];
};

/**
 * Finds and records the intros, recaps and credits across a library — from every file's named
 * chapters, then intros by listening to each season and credits in every season and film — each
 * done once per item and marked so apart, a file read again keeping only what its chapters name
 * now, and reporting progress as it goes.
 *
 * @param options - The library to work through, the providers to ask, where to record what is
 *   found, and where to report progress.
 * @returns How many items were marked.
 */
const detectLibrarySegments = async ({
  libraryId,
  correlationId,
  chapterProviders = [],
  providers,
  creditProviders = [],
  isChaptersOnly = false,
  segments,
  listCandidates,
  markChaptersRead,
  markComplete,
  markCreditsComplete,
  onProblem,
  onProgress,
  isCancelled,
}: DetectLibrarySegmentsOptions): Promise<number> => {
  const candidates = await listCandidates(libraryId);
  const looked: Phase[] = [
    {
      asking: chapterProviders,
      mark: markChaptersRead,
      rereads: "chapter",
      groups:
        chapterProviders.length === 0
          ? []
          : candidates
              .filter((one) => one.isExtra !== true && one.isChaptersRead !== true)
              .map((one) => [one]),
    },
  ];
  const phases: Phase[] = isChaptersOnly
    ? looked
    : [
        ...looked,
        {
          asking: providers,
          mark: markComplete,
          groups: [...groupBySeason(candidates).values()].filter((group) =>
            group.some((candidate) => !candidate.isComplete),
          ),
        },
        {
          asking: creditProviders,
          mark: markCreditsComplete,
          groups:
            creditProviders.length === 0
              ? []
              : groupForCredits(candidates).filter((group) =>
                  group.some((candidate) => !candidate.isCreditsComplete),
                ),
        },
      ];
  const total = phases.reduce(
    (sum, phase) => sum + phase.groups.reduce((count, group) => count + group.length, 0),
    0,
  );
  const marked = new Set<string>();
  let processed = 0;

  onProgress?.(processed, total);

  for (const { asking, mark, groups, rereads } of phases) {
    for (const group of groups) {
      if (isCancelled?.() === true) {
        return marked.size;
      }

      const baseline = processed;

      const { segments: found, wasAsked } = await resolveSegments(
        asking,
        group,
        onProblem,
        () => {
          processed += 1;
          onProgress?.(Math.min(processed, baseline + group.length), total);
        },
        correlationId,
      );

      for (const { mediaId } of group) {
        const detected = found.get(mediaId);
        const isReread = wasAsked && rereads !== undefined;

        if (detected === undefined && !isReread) {
          continue;
        }

        const held = await segments.held(mediaId);
        const kept = isReread ? held.filter((one) => one.source !== rereads) : held;

        if (detected === undefined && kept.length === held.length) {
          continue;
        }

        await segments.replace(mediaId, mergeDetected(kept, detected ?? []));

        if (detected !== undefined) {
          marked.add(mediaId);
        }
      }

      if (wasAsked && mark !== undefined) {
        for (const candidate of group) {
          await mark(candidate.mediaId);
        }
      }

      processed = baseline + group.length;
      onProgress?.(processed, total);
    }
  }

  return marked.size;
};

export type { GroupedCandidate };

export { detectLibrarySegments, groupBySeason, groupForCredits, mergeDetected };
