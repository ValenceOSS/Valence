import type { VideoChapter } from "@ValenceContracts/schemas/VideoChapter";
import type { ChapterEdits } from "@ValenceServer/chapters/KeptEditsSchema";
import type { FoundChapters } from "@ValenceServer/chapters/KeptFoundSchema";
import { lastsAsLong } from "@ValenceServer/chapters/lastsAsLong";
import { stillFits } from "@ValenceServer/chapters/stillFits";

type VideoChapterSources = {
  lastsSeconds: number;
  edits: ChapterEdits;
  found: FoundChapters | null;
  splitsAtScenes: boolean;
};

/**
 * The chapters a film or episode is played with: the ones typed by hand first, then the file's own,
 * and only for a file with none, the ones found where its scenes change, while the server splits
 * films that way or an administrator chose them for this one.
 *
 * @param own - The chapters the file marks.
 * @param sources - The chapters kept beside them, and what is preferred.
 * @returns The chapters.
 */
const chooseVideoChapters = (
  own: readonly VideoChapter[],
  { lastsSeconds, edits, found, splitsAtScenes }: VideoChapterSources,
): VideoChapter[] => {
  if (edits.edited !== null && stillFits(lastsSeconds, edits.edited.lastsSeconds)) {
    return edits.edited.chapters;
  }

  const split =
    found !== null && lastsAsLong(lastsSeconds, found.lastsSeconds) ? found.chapters : [];

  if (edits.use === "found" && split.length > 0) {
    return split;
  }

  return own.length > 0 || edits.use === "files" || !splitsAtScenes ? [...own] : split;
};

export { chooseVideoChapters };
