import { chmod, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { folderProblemOf } from "@ValenceServer/library/unreadable/folderProblemOf";

const IS_ROOT = process.getuid?.() === 0;

describe("folderProblemOf", () => {
  it.skipIf(IS_ROOT)("says this server may not open a folder", async () => {
    const directory = await mkdtemp(join(tmpdir(), "valence-folder-"));

    await chmod(directory, 0o000);

    const problem = await folderProblemOf(directory);

    await chmod(directory, 0o700);

    expect(problem).toMatchObject({ code: "server.library.unreadable.folderNotAllowedAs" });
  });

  it("says a folder has gone", async () => {
    await expect(folderProblemOf("/nowhere/at/all")).resolves.toMatchObject({
      code: "server.library.unreadable.folderIsGone",
    });
  });

  it("says a folder that opens was too deep to walk into", async () => {
    const directory = await mkdtemp(join(tmpdir(), "valence-folder-"));

    await expect(folderProblemOf(directory)).resolves.toMatchObject({
      code: "server.library.unreadable.folderTooDeep",
    });
  });

  it("keeps any other failure in the system’s own words", async () => {
    await expect(folderProblemOf(import.meta.filename)).resolves.toMatchObject({
      code: "server.library.unreadable.folderFailed",
      values: { detail: "ENOTDIR" },
    });
  });
});
