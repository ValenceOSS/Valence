import { chmod, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { problemOfUnreadablePath } from "@ValenceServer/library/unreadable/problemOfUnreadablePath";

const IS_ROOT = process.getuid?.() === 0;

describe("problemOfUnreadablePath", () => {
  it.skipIf(IS_ROOT)("says why a folder could not be opened", async () => {
    const directory = await mkdtemp(join(tmpdir(), "valence-path-"));

    await chmod(directory, 0o000);

    const problem = await problemOfUnreadablePath(directory);

    await chmod(directory, 0o700);

    expect(problem).toMatchObject({ code: "server.library.unreadable.folderNotAllowedAs" });
  });

  it("says why a file could not be looked at", async () => {
    const directory = await mkdtemp(join(tmpdir(), "valence-path-"));
    const path = join(directory, "empty.mp3");

    await writeFile(path, "");

    await expect(problemOfUnreadablePath(path)).resolves.toMatchObject({
      code: "server.library.unreadable.isEmpty",
    });
  });

  it("says a file that reads fine now was gone when it was looked at", async () => {
    const directory = await mkdtemp(join(tmpdir(), "valence-path-"));
    const path = join(directory, "track.mp3");

    await writeFile(path, "a track");

    await expect(problemOfUnreadablePath(path)).resolves.toMatchObject({
      code: "server.library.unreadable.isGone",
    });
  });
});
