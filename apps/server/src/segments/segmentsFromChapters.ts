import type { SegmentKind } from "@ValenceContracts/schemas/MediaSegment";
import type { VideoChapter } from "@ValenceContracts/schemas/VideoChapter";
import type { HeldSegment } from "@ValenceServer/segments/HeldSegment";
import { kindOfChapter } from "@ValenceServer/segments/kindOfChapter";
import { isPlausible } from "@ValenceServer/segments/SegmentProvider";

type Stretch = { kind: SegmentKind; startSeconds: number; endSeconds: number };

/**
 * Reads the intro, recap, credits and preview a file's chapters name, each running from its chapter's
 * start to its end, or to the next chapter's start where the file gives no end, with chapters of the
 * same kind side by side taken together, the first plausible intro and recap and the last plausible
 * credits kept.
 *
 * @param chapters - The file's chapters, in order.
 * @param durationSeconds - How long the file runs.
 * @returns The stretches its chapters name.
 */
const segmentsFromChapters = (
  chapters: readonly VideoChapter[],
  durationSeconds: number,
): HeldSegment[] => {
  const ordered = chapters.toSorted((a, b) => a.startSeconds - b.startSeconds);
  const runs = Math.max(durationSeconds, ...ordered.map((one) => one.endSeconds));
  const stretches: Stretch[] = [];

  ordered.forEach((chapter, at) => {
    const kind = kindOfChapter(chapter.title, chapter.startSeconds, runs);
    const nextStart = ordered[at + 1]?.startSeconds ?? runs;
    const endSeconds = chapter.endSeconds > chapter.startSeconds ? chapter.endSeconds : nextStart;
    const before = stretches.at(-1);

    if (kind === null) {
      return;
    }

    if (before?.kind === kind && Math.abs(before.endSeconds - chapter.startSeconds) < 1) {
      before.endSeconds = endSeconds;

      return;
    }

    stretches.push({ kind, startSeconds: chapter.startSeconds, endSeconds });
  });

  const plausible = stretches.filter((one) => isPlausible(one, runs));
  const kept = [
    ...(["intro", "recap"] as const).flatMap((kind) =>
      plausible.filter((one) => one.kind === kind).slice(0, 1),
    ),
    ...(["credits", "preview"] as const).flatMap((kind) =>
      plausible.filter((one) => one.kind === kind).slice(-1),
    ),
  ];

  return kept
    .toSorted((a, b) => a.startSeconds - b.startSeconds)
    .map((one) => ({ ...one, source: "chapter" }));
};

export { segmentsFromChapters };
