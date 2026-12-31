import { describe, expect, it, vi } from "vitest";
import {
  detectLibrarySegments,
  groupBySeason,
  groupForCredits,
  mergeDetected,
} from "@ValenceServer/segments/detectLibrarySegments";
import { createMemorySegmentService } from "@ValenceServer/segments/createMemorySegmentService";
import { createChapterSegmentProvider } from "@ValenceServer/segments/createChapterSegmentProvider";
import type { GroupedCandidate } from "@ValenceServer/segments/detectLibrarySegments";
import type { HeldSegment } from "@ValenceServer/segments/HeldSegment";
import type { SegmentCandidate, SegmentProvider } from "@ValenceServer/segments/SegmentProvider";
import type { MediaProbe } from "@ValenceServer/transcoder/TranscoderClient";
import type { MediaSegment } from "@ValenceContracts/schemas/MediaSegment";

const LIBRARY_ID = "library-1";

const probe: MediaProbe = {
  container: "mkv",
  durationSeconds: 1440,
  bitrateKbps: 4000,
  video: null,
  audioStreams: [],
  subtitleStreams: [],
  chapters: [],
};

const episode = (
  mediaId: string,
  seriesId: string | null,
  seasonNumber: number | null,
  isComplete = false,
): GroupedCandidate => ({
  mediaId,
  path: `/media/${mediaId}.mkv`,
  probe,
  durationSeconds: 1440,
  seriesId,
  seasonNumber,
  isComplete,
  isCreditsComplete: false,
});

const intro: MediaSegment = {
  kind: "intro",
  startSeconds: 30,
  endSeconds: 120,
  source: "fingerprint",
};

const providerThat = (
  detect: (group: SegmentCandidate[]) => Map<string, MediaSegment[]>,
  name = "test",
): SegmentProvider => ({
  name,
  detect: (group) => Promise.resolve(detect(group)),
});

/**
 * A provider that reports each item as it finishes with it, the way fingerprinting does.
 */
const providerThatTicks = (name = "fingerprint"): SegmentProvider => ({
  name,
  detect: (group, onItemDone) => {
    group.forEach(() => {
      onItemDone?.();
    });

    return Promise.resolve(new Map());
  },
});

describe("groupBySeason", () => {
  it("puts one season together", () => {
    const groups = groupBySeason([
      episode("a", "Some Show", 1),
      episode("b", "Some Show", 1),
      episode("c", "Some Show", 1),
    ]);

    expect(groups.size).toBe(1);
    expect([...groups.values()][0]).toHaveLength(3);
  });

  it("keeps seasons apart, because a theme can be re-recorded between them", () => {
    const groups = groupBySeason([episode("a", "Some Show", 1), episode("b", "Some Show", 2)]);

    expect(groups.size).toBe(2);
  });

  it("keeps shows apart", () => {
    const groups = groupBySeason([episode("a", "Some Show", 1), episode("b", "Other Show", 1)]);

    expect(groups.size).toBe(2);
  });

  it("keeps two programmes of the same name apart, which a title could not", () => {
    const theOfficeUk = "series-uk";
    const theOfficeUs = "series-us";

    const groups = groupBySeason([
      episode("a", theOfficeUk, 1),
      episode("b", theOfficeUk, 1),
      episode("c", theOfficeUs, 1),
      episode("d", theOfficeUs, 1),
    ]);

    expect(groups.size).toBe(2);
    expect([...groups.values()].map((group) => group.length)).toEqual([2, 2]);
  });

  it("still keeps one programme together across a rename, since the id does not move", () => {
    const groups = groupBySeason([episode("a", "series-1", 1), episode("b", "series-1", 1)]);

    expect(groups.size).toBe(1);
  });

  it("leaves films out, since a film has no intro worth skipping", () => {
    const groups = groupBySeason([
      episode("a", null, null),
      episode("b", null, null),
      episode("c", "Some Show", 1),
    ]);

    expect([...groups.values()].flat().map((candidate) => candidate.mediaId)).toEqual(["c"]);
  });
});

describe("detectLibrarySegments", () => {
  it("records what a provider found", async () => {
    const segments = createMemorySegmentService();

    const marked = await detectLibrarySegments({
      libraryId: LIBRARY_ID,
      providers: [providerThat(() => new Map([["a", [intro]]]))],
      segments,
      markComplete: () => Promise.resolve(),
      listCandidates: () => Promise.resolve([episode("a", "Some Show", 1)]),
    });

    expect(marked).toBe(1);
    await expect(segments.list("a")).resolves.toEqual([intro]);
  });

  it("asks a provider about one season at a time", async () => {
    const seen: number[] = [];
    const segments = createMemorySegmentService();

    await detectLibrarySegments({
      libraryId: LIBRARY_ID,
      providers: [
        providerThat((group) => {
          seen.push(group.length);

          return new Map();
        }),
      ],
      segments,
      markComplete: () => Promise.resolve(),
      listCandidates: () =>
        Promise.resolve([
          episode("a", "Some Show", 1),
          episode("b", "Some Show", 1),
          episode("c", "Some Show", 2),
        ]),
    });

    expect(seen.sort()).toEqual([1, 2]);
  });

  it("reports progress in episodes rather than seasons, so an uneven season does not look like an equal step", async () => {
    const onProgress = vi.fn();
    const segments = createMemorySegmentService();

    await detectLibrarySegments({
      libraryId: LIBRARY_ID,
      providers: [providerThat(() => new Map())],
      segments,
      markComplete: () => Promise.resolve(),
      listCandidates: () =>
        Promise.resolve([
          episode("a", "Some Show", 1),
          episode("b", "Some Show", 1),
          episode("c", "Some Show", 2),
          episode("d", "Some Show", 2),
          episode("e", "Some Show", 2),
        ]),
      onProgress,
    });

    expect(onProgress).toHaveBeenCalledWith(0, 5);
    expect(onProgress).toHaveBeenLastCalledWith(5, 5);
    expect(onProgress).toHaveBeenCalledTimes(3);
  });

  it("moves the bar as a provider reports each episode, not just once per season", async () => {
    const onProgress = vi.fn();
    const segments = createMemorySegmentService();

    await detectLibrarySegments({
      libraryId: LIBRARY_ID,
      providers: [providerThatTicks()],
      segments,
      markComplete: () => Promise.resolve(),
      listCandidates: () =>
        Promise.resolve([
          episode("a", "Some Show", 1),
          episode("b", "Some Show", 1),
          episode("c", "Some Show", 1),
        ]),
      onProgress,
    });

    expect(onProgress).toHaveBeenCalledWith(0, 3);
    expect(onProgress).toHaveBeenCalledWith(1, 3);
    expect(onProgress).toHaveBeenCalledWith(2, 3);
    expect(onProgress).toHaveBeenLastCalledWith(3, 3);
  });

  it("never lets a provider push progress past what a season could actually contain", async () => {
    const onProgress = vi.fn();
    const segments = createMemorySegmentService();

    const overReporting: SegmentProvider = {
      name: "overzealous",
      detect: (group, onItemDone) => {
        for (let count = 0; count < group.length + 5; count += 1) {
          onItemDone?.();
        }

        return Promise.resolve(new Map());
      },
    };

    await detectLibrarySegments({
      libraryId: LIBRARY_ID,
      providers: [overReporting],
      segments,
      markComplete: () => Promise.resolve(),
      listCandidates: () => Promise.resolve([episode("a", "Some Show", 1)]),
      onProgress,
    });

    for (const call of onProgress.mock.calls) {
      expect(call[0]).toBeLessThanOrEqual(1);
    }
  });

  it("replaces what was known rather than adding to it", async () => {
    const segments = createMemorySegmentService({ a: [{ ...intro, startSeconds: 999 }] });

    await detectLibrarySegments({
      libraryId: LIBRARY_ID,
      providers: [providerThat(() => new Map([["a", [intro]]]))],
      segments,
      markComplete: () => Promise.resolve(),
      listCandidates: () => Promise.resolve([episode("a", "Some Show", 1)]),
    });

    await expect(segments.list("a")).resolves.toEqual([intro]);
  });

  it("prefers what a human named over what a machine measured", async () => {
    const segments = createMemorySegmentService();

    await detectLibrarySegments({
      libraryId: LIBRARY_ID,
      providers: [
        providerThat(() => new Map([["a", [intro]]]), "marks"),
        providerThat(
          () =>
            new Map([
              ["a", [{ kind: "intro", startSeconds: 55, endSeconds: 140, source: "fingerprint" }]],
            ]),
          "fingerprint",
        ),
      ],
      segments,
      markComplete: () => Promise.resolve(),
      listCandidates: () => Promise.resolve([episode("a", "Some Show", 1)]),
    });

    await expect(segments.list("a")).resolves.toEqual([intro]);
  });

  it("carries on when a provider fails", async () => {
    const onProblem = vi.fn();
    const segments = createMemorySegmentService();

    const marked = await detectLibrarySegments({
      libraryId: LIBRARY_ID,
      providers: [
        {
          name: "broken",
          detect: () => Promise.reject(new Error("ffmpeg went away")),
        },
        providerThat(() => new Map([["a", [intro]]])),
      ],
      segments,
      markComplete: () => Promise.resolve(),
      listCandidates: () => Promise.resolve([episode("a", "Some Show", 1)]),
      onProblem,
    });

    expect(onProblem).toHaveBeenCalledWith("broken", "ffmpeg went away");
    expect(marked).toBe(1);
  });

  it("refuses a range that could not possibly be an intro", async () => {
    const segments = createMemorySegmentService();

    const marked = await detectLibrarySegments({
      libraryId: LIBRARY_ID,
      providers: [
        providerThat(
          () =>
            new Map([
              ["a", [{ kind: "intro", startSeconds: 20, endSeconds: 1200, source: "fingerprint" }]],
            ]),
        ),
      ],
      segments,
      markComplete: () => Promise.resolve(),
      listCandidates: () => Promise.resolve([episode("a", "Some Show", 1)]),
    });

    expect(marked).toBe(0);
    await expect(segments.list("a")).resolves.toEqual([]);
  });

  it("leaves a season alone once every episode in it has been listened to", async () => {
    const seen: string[][] = [];
    const segments = createMemorySegmentService();

    await detectLibrarySegments({
      libraryId: LIBRARY_ID,
      providers: [
        providerThat((group) => {
          seen.push(group.map((candidate) => candidate.mediaId));

          return new Map();
        }),
      ],
      segments,
      markComplete: () => Promise.resolve(),
      listCandidates: () =>
        Promise.resolve([
          episode("a", "Some Show", 1, true),
          episode("b", "Some Show", 1, true),
          episode("c", "Other Show", 1, false),
        ]),
    });

    expect(seen).toEqual([["c"]]);
  });

  it("brings a whole season back through when one episode in it is new", async () => {
    const seen: string[][] = [];
    const segments = createMemorySegmentService();

    await detectLibrarySegments({
      libraryId: LIBRARY_ID,
      providers: [
        providerThat((group) => {
          seen.push(group.map((candidate) => candidate.mediaId));

          return new Map();
        }),
      ],
      segments,
      markComplete: () => Promise.resolve(),
      listCandidates: () =>
        Promise.resolve([episode("a", "Some Show", 1, true), episode("b", "Some Show", 1, false)]),
    });

    expect(seen).toEqual([["a", "b"]]);
  });

  it("marks every episode of a season it looked at, not only the ones with a segment", async () => {
    const completed: string[] = [];
    const segments = createMemorySegmentService();

    await detectLibrarySegments({
      libraryId: LIBRARY_ID,
      providers: [providerThat(() => new Map([["a", [intro]]]))],
      segments,
      markComplete: (mediaId) => {
        completed.push(mediaId);

        return Promise.resolve();
      },
      listCandidates: () =>
        Promise.resolve([episode("a", "Some Show", 1), episode("b", "Some Show", 1)]),
    });

    expect(completed).toEqual(["a", "b"]);
  });

  it("counts only the outstanding seasons toward progress", async () => {
    const onProgress = vi.fn();
    const segments = createMemorySegmentService();

    await detectLibrarySegments({
      libraryId: LIBRARY_ID,
      providers: [providerThat(() => new Map())],
      segments,
      markComplete: () => Promise.resolve(),
      listCandidates: () =>
        Promise.resolve([
          episode("a", "Some Show", 1, true),
          episode("b", "Some Show", 1, true),
          episode("c", "Other Show", 1, false),
        ]),
      onProgress,
    });

    expect(onProgress).toHaveBeenLastCalledWith(1, 1);
  });

  it("records nothing for a library with nothing in it", async () => {
    const segments = createMemorySegmentService();

    await expect(
      detectLibrarySegments({
        libraryId: LIBRARY_ID,
        providers: [providerThat(() => new Map())],
        segments,
        markComplete: () => Promise.resolve(),
        listCandidates: () => Promise.resolve([]),
      }),
    ).resolves.toBe(0);
  });
});

describe("when nothing can be asked", () => {
  it("leaves a season outstanding rather than marking it done", async () => {
    const completed: string[] = [];

    await detectLibrarySegments({
      libraryId: LIBRARY_ID,
      providers: [
        {
          name: "fingerprint",
          detect: () => Promise.reject(new Error("fetch failed")),
        },
      ],
      segments: createMemorySegmentService(),
      markComplete: (mediaId) => {
        completed.push(mediaId);

        return Promise.resolve();
      },
      listCandidates: () => Promise.resolve([episode("a", "Some Show", 1)]),
    });

    expect(completed).toEqual([]);
  });

  it("still marks a season done when a provider ran and simply found nothing", async () => {
    const completed: string[] = [];

    await detectLibrarySegments({
      libraryId: LIBRARY_ID,
      providers: [providerThat(() => new Map())],
      segments: createMemorySegmentService(),
      markComplete: (mediaId) => {
        completed.push(mediaId);

        return Promise.resolve();
      },
      listCandidates: () => Promise.resolve([episode("a", "Some Show", 1)]),
    });

    expect(completed).toEqual(["a"]);
  });

  it("looks for credits in a library whose intros were all found long ago", async () => {
    const asked: string[][] = [];
    const credited: string[] = [];
    const intros = vi.fn(() => new Map<string, MediaSegment[]>());

    await detectLibrarySegments({
      libraryId: LIBRARY_ID,
      providers: [providerThat(intros)],
      creditProviders: [
        providerThat((group) => {
          asked.push(group.map((one) => one.mediaId));

          return new Map([["a", [credits]]]);
        }, "credits"),
      ],
      segments: createMemorySegmentService(),
      markComplete: () => Promise.resolve(),
      markCreditsComplete: (mediaId) => {
        credited.push(mediaId);

        return Promise.resolve();
      },
      listCandidates: () =>
        Promise.resolve([episode("a", "Some Show", 1, true), episode("b", "Some Show", 1, true)]),
    });

    expect(intros).not.toHaveBeenCalled();
    expect(asked).toEqual([["a", "b"]]);
    expect(credited).toEqual(["a", "b"]);
  });

  it("looks for credits in each film on its own", async () => {
    const asked: string[][] = [];

    await detectLibrarySegments({
      libraryId: LIBRARY_ID,
      providers: [],
      creditProviders: [
        providerThat((group) => {
          asked.push(group.map((one) => one.mediaId));

          return new Map();
        }, "credits"),
      ],
      segments: createMemorySegmentService(),
      markComplete: () => Promise.resolve(),
      listCandidates: () =>
        Promise.resolve([episode("film", null, null), episode("other film", null, null)]),
    });

    expect(asked).toEqual([["film"], ["other film"]]);
  });
});

const credits: MediaSegment = {
  kind: "credits",
  startSeconds: 1300,
  endSeconds: 1440,
  source: "fingerprint",
};

describe("groupForCredits", () => {
  it("keeps each season together and gives each film its own group, leaving extras out", () => {
    const groups = groupForCredits([
      episode("a", "Some Show", 1),
      episode("b", "Some Show", 1),
      episode("film", null, null),
      { ...episode("trailer", null, null), isExtra: true },
    ]);

    expect(groups.map((group) => group.map((one) => one.mediaId))).toEqual([["a", "b"], ["film"]]);
  });
});

describe("mergeDetected", () => {
  it("keeps what another server told Valence beside what it found itself, for that to win", () => {
    const imported: MediaSegment = { ...credits, startSeconds: 1290, source: "imported" };

    expect(mergeDetected([imported], [credits])).toEqual([imported, credits]);
  });

  it("never touches a marker set by hand", () => {
    const manual: MediaSegment = { ...credits, startSeconds: 1250, source: "manual" };
    const before: MediaSegment = { ...credits, startSeconds: 1200 };

    expect(mergeDetected([manual, before], [credits])).toEqual([manual, credits]);
  });

  it("keeps an intro found before beside credits found now", () => {
    expect(mergeDetected([intro], [credits])).toEqual([intro, credits]);
  });

  it("replaces what it found before with what it found now, the same way", () => {
    expect(mergeDetected([{ ...credits, startSeconds: 1200 }], [credits])).toEqual([credits]);
  });

  it("keeps what the chapters said beside what listening found", () => {
    const named = { ...intro, startSeconds: 0, source: "chapter" as const };

    expect(mergeDetected([named], [intro])).toEqual([named, intro]);
  });
});

describe("detectLibrarySegments, reading chapters", () => {
  const named = (
    mediaId: string,
    chapters: MediaProbe["chapters"],
    seriesId: string | null = null,
  ): GroupedCandidate => ({
    ...episode(mediaId, seriesId, seriesId === null ? null : 1),
    probe: { ...probe, chapters },
  });

  const OPENING = [
    { title: "Prologue", startSeconds: 0, endSeconds: 95 },
    { title: "Opening", startSeconds: 95, endSeconds: 185 },
    { title: "Part A", startSeconds: 185, endSeconds: 1330 },
    { title: "Ending", startSeconds: 1330, endSeconds: 1420 },
    { title: "Preview", startSeconds: 1420, endSeconds: 1440 },
  ];

  it("reads a film’s and a short season’s chapters, marking each file read, even where nothing listens", async () => {
    const segments = createMemorySegmentService();
    const read = vi.fn((_mediaId: string) => Promise.resolve());

    await detectLibrarySegments({
      libraryId: LIBRARY_ID,
      chapterProviders: [createChapterSegmentProvider()],
      providers: [providerThat(() => new Map())],
      segments,
      markChaptersRead: read,
      markComplete: () => Promise.resolve(),
      listCandidates: () =>
        Promise.resolve([
          named("film", OPENING),
          named("episode", OPENING, "Some Show"),
          { ...named("extra", OPENING), isExtra: true },
          { ...named("done", OPENING), isChaptersRead: true },
        ]),
    });

    for (const mediaId of ["film", "episode"]) {
      await expect(segments.list(mediaId)).resolves.toEqual([
        { kind: "intro", startSeconds: 95, endSeconds: 185, source: "fingerprint" },
        { kind: "credits", startSeconds: 1330, endSeconds: 1420, source: "fingerprint" },
        { kind: "preview", startSeconds: 1420, endSeconds: 1440, source: "fingerprint" },
      ]);
    }

    expect(segments.state["film"]?.map((one) => one.source)).toEqual([
      "chapter",
      "chapter",
      "chapter",
    ]);
    expect(segments.state["extra"]).toBeUndefined();
    expect(segments.state["done"]).toBeUndefined();
    expect(read.mock.calls.map(([mediaId]) => mediaId)).toEqual(["film", "episode"]);
  });

  it("reads only the chapters where only they are asked for", async () => {
    const listening = vi.fn(() => new Map<string, MediaSegment[]>());
    const segments = createMemorySegmentService();

    await detectLibrarySegments({
      libraryId: LIBRARY_ID,
      chapterProviders: [createChapterSegmentProvider()],
      providers: [providerThat(listening)],
      creditProviders: [providerThat(listening)],
      isChaptersOnly: true,
      segments,
      markComplete: () => Promise.resolve(),
      listCandidates: () =>
        Promise.resolve([
          named("a", OPENING, "Some Show"),
          named("b", OPENING, "Some Show"),
          named("c", OPENING, "Some Show"),
        ]),
    });

    expect(listening).not.toHaveBeenCalled();
    await expect(segments.list("a")).resolves.toHaveLength(3);
  });

  it("never overwrites an intro set by hand, which wins over the chapters", async () => {
    const manual: MediaSegment = {
      kind: "intro",
      startSeconds: 90,
      endSeconds: 180,
      source: "manual",
    };
    const segments = createMemorySegmentService({ film: [manual] });

    await detectLibrarySegments({
      libraryId: LIBRARY_ID,
      chapterProviders: [createChapterSegmentProvider()],
      providers: [],
      segments,
      markComplete: () => Promise.resolve(),
      listCandidates: () => Promise.resolve([named("film", OPENING)]),
    });

    expect(segments.state["film"]).toContainEqual(manual);
    await expect(segments.list("film")).resolves.toContainEqual(manual);
  });

  it("forgets what a replaced file’s old chapters named, and nothing else", async () => {
    const heard: HeldSegment = {
      kind: "intro",
      startSeconds: 30,
      endSeconds: 90,
      source: "fingerprint",
    };
    const segments = createMemorySegmentService({
      film: [{ kind: "intro", startSeconds: 0, endSeconds: 60, source: "chapter" }, heard],
    });

    await detectLibrarySegments({
      libraryId: LIBRARY_ID,
      chapterProviders: [createChapterSegmentProvider()],
      providers: [],
      segments,
      markComplete: () => Promise.resolve(),
      listCandidates: () =>
        Promise.resolve([named("film", [{ title: "Story", startSeconds: 0, endSeconds: 1440 }])]),
    });

    expect(segments.state["film"]).toEqual([heard]);
  });
});
