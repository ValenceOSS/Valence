import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { library, mediaItem, mediaItemJob } from "@ValenceServer/db/Schema";
import { aMediaItemRow } from "@ValenceServer/testing/aMediaItemRow";
import { createDatabaseSegmentService } from "@ValenceServer/segments/createDatabaseSegmentService";
import {
  DETECT_SEGMENTS_JOB,
  DETECTED_CREDITS_MARK,
  READ_CHAPTERS_MARK,
} from "@ValenceServer/jobs/JobQueue";
import { createClearableLibrary } from "@ValenceServer/library/createClearableLibrary";

const STARTING_DATABASE_MS = 60_000;

describe("createClearableLibrary", () => {
  it(
    "forgets the intros and credits detection found, so they are found again, keeping those set by hand or imported",
    async () => {
      const db = await aMigratedDatabase();
      const segments = createDatabaseSegmentService(db);

      await db.insert(library).values({ id: "lib", name: "Films", kind: "movies", path: "/lib" });
      await db.insert(mediaItem).values(aMediaItemRow("film", "lib"));
      await db.insert(mediaItemJob).values(
        [DETECT_SEGMENTS_JOB, DETECTED_CREDITS_MARK, READ_CHAPTERS_MARK].map((kind) => ({
          mediaItemId: "film",
          kind,
        })),
      );
      await segments.replace("film", [
        { kind: "intro", startSeconds: 0, endSeconds: 90, source: "chapter" },
        { kind: "intro", startSeconds: 5, endSeconds: 85, source: "manual" },
        { kind: "credits", startSeconds: 5000, endSeconds: 5400, source: "fingerprint" },
        { kind: "recap", startSeconds: 0, endSeconds: 30, source: "imported" },
      ]);

      await expect(createClearableLibrary(db).empty("lib", "intros")).resolves.toEqual([]);

      expect((await segments.held("film")).map((one) => one.source).toSorted()).toEqual([
        "imported",
        "manual",
      ]);
      await expect(db.select().from(mediaItemJob)).resolves.toEqual([]);
    },
    STARTING_DATABASE_MS,
  );
});
